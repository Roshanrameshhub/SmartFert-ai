from __future__ import annotations

from typing import Any, Dict, List, Optional
from uuid import uuid4

from app.core.config import Settings, get_settings
from app.core.errors import NotFoundError, PhUnavailableError
from app.db.database import get_db, utcnow
from app.ml.model1.predictor import predict_npk
from app.ml.model2.predictor import predict_application_rate
from app.schemas.prediction import (
    LandFertilizerResult,
    Model1Result,
    Model2Result,
    PredictionHistoryItem,
    PredictionInputs,
    PredictionRequest,
    PredictionResponse,
    PredictionSources,
)
from app.services.land_area import to_hectares, total_fertilizer_from_rate
from app.services.metadata_service import MetadataService
from app.services.moisture_classifier import classify_soil_moisture
from app.services.sensor_service import SensorService
from app.services.weather_service import WeatherService


class PredictionService:
    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self.sensors = SensorService(self.settings)
        self.weather = WeatherService(self.settings)
        self.metadata = MetadataService(self.settings)

    async def run_prediction(self, req: PredictionRequest) -> PredictionResponse:
        # 1–3. Farmer inputs + sensors + weather
        sensor = self.sensors.require_latest_for_prediction(req.device_id)
        weather = await self.weather.get_weather()

        temperature = float(sensor["temperature"])
        humidity = float(sensor["humidity"])
        moisture_raw = float(sensor["soil_moisture"])
        moisture_level = sensor.get("soil_moisture_level") or classify_soil_moisture(
            moisture_raw, self.settings
        )

        # pH: prefer ESP32 when available; else farmer-provided soil_ph; never invent.
        sensor_ph = sensor.get("ph")
        if sensor_ph is not None:
            soil_ph = float(sensor_ph)
            ph_source = "esp32" if sensor.get("_source") != "demo" else "demo"
        elif req.soil_ph is not None:
            soil_ph = float(req.soil_ph)
            ph_source = "farmer"
        else:
            raise PhUnavailableError(
                "pH unavailable: ESP32 pH sensor has no value and soil_ph was not provided"
            )

        rainfall = float(weather.rainfall.value if weather.rainfall.value is not None else 0.0)
        wind_speed = float(
            weather.wind_speed.value if weather.wind_speed.value is not None else 0.0
        )

        # 4. Validate categories
        self.metadata.validate_categories(
            crop_type=req.crop_type,
            soil_type=req.soil_type,
            growth_stage=req.growth_stage,
            irrigation_type=req.irrigation_type,
            fertilizer_type=req.fertilizer_type,
            soil_moisture_level=moisture_level,
        )

        sensor_source = "demo" if sensor.get("_source") == "demo" else "esp32"
        weather_source = weather.rainfall.source

        # 6–8. Model 1 — map Crop_Type → label (notebook cell 32)
        npk = predict_npk(
            label=req.crop_type,
            temperature=temperature,
            humidity=humidity,
            ph=soil_ph,
            rainfall=rainfall,
        )

        # 9–11. Model 2 — N/P/K from Model 1 only (still kg/ha)
        application_rate = predict_application_rate(
            crop_type=req.crop_type,
            soil_type=req.soil_type,
            soil_ph=soil_ph,
            rainfall=rainfall,
            temperature=temperature,
            humidity=humidity,
            wind_speed=wind_speed,
            soil_moisture_level=moisture_level,
            growth_stage=req.growth_stage,
            irrigation_type=req.irrigation_type,
            predicted_n=npk["predicted_n"],
            predicted_p=npk["predicted_p"],
            predicted_k=npk["predicted_k"],
            fertilizer_type=req.fertilizer_type,
        )

        # Post–Model 2: scale kg/ha by farmer land area (not an ML step)
        land_area_ha = to_hectares(req.land_size, req.land_unit)
        total_kg, total_g = total_fertilizer_from_rate(application_rate, land_area_ha)
        land_result = LandFertilizerResult(
            application_rate_kg_ha=application_rate,
            land_size=req.land_size,
            land_unit=req.land_unit,
            land_area_ha=land_area_ha,
            total_fertilizer_kg=total_kg,
            total_fertilizer_g=total_g,
        )

        prediction_id = str(uuid4())
        created_at = utcnow()
        row = {
            "id": prediction_id,
            "created_at": created_at.isoformat(),
            "crop_type": req.crop_type,
            "soil_type": req.soil_type,
            "soil_ph": soil_ph,
            "rainfall": rainfall,
            "temperature": temperature,
            "humidity": humidity,
            "wind_speed": wind_speed,
            "soil_moisture_level": moisture_level,
            "growth_stage": req.growth_stage,
            "irrigation_type": req.irrigation_type,
            "fertilizer_type": req.fertilizer_type,
            "predicted_n": npk["predicted_n"],
            "predicted_p": npk["predicted_p"],
            "predicted_k": npk["predicted_k"],
            "application_rate": application_rate,
            "land_size": req.land_size,
            "land_unit": req.land_unit,
            "land_area_ha": land_area_ha,
            "total_fertilizer_kg": total_kg,
            "total_fertilizer_g": total_g,
        }
        get_db().save_prediction(row)

        return PredictionResponse(
            prediction_id=prediction_id,
            model1=Model1Result(**npk),
            model2=Model2Result(application_rate=application_rate),
            land=land_result,
            inputs=PredictionInputs(
                crop_type=req.crop_type,
                soil_type=req.soil_type,
                soil_ph=soil_ph,
                rainfall=rainfall,
                temperature=temperature,
                humidity=humidity,
                wind_speed=wind_speed,
                soil_moisture_level=moisture_level,
                growth_stage=req.growth_stage,
                irrigation_type=req.irrigation_type,
                fertilizer_type=req.fertilizer_type,
                land_size=req.land_size,
                land_unit=req.land_unit,
            ),
            sources=PredictionSources(
                temperature=sensor_source,
                humidity=sensor_source,
                soil_moisture=sensor_source,
                ph=ph_source,
                rainfall=weather_source,
                wind_speed=weather_source,
            ),
            created_at=created_at,
            Predicted_N=npk["predicted_n"],
            Predicted_P=npk["predicted_p"],
            Predicted_K=npk["predicted_k"],
            Application_Rate=application_rate,
            Unit="kg/ha",
            application_rate_kg_ha=application_rate,
            land_size=req.land_size,
            land_unit=req.land_unit,
            land_area_ha=land_area_ha,
            total_fertilizer_kg=total_kg,
            total_fertilizer_g=total_g,
        )

    def list_predictions(self, limit: int = 50) -> List[PredictionHistoryItem]:
        rows = get_db().list_predictions(limit=limit)
        return [self._to_history(r) for r in rows]

    def get_prediction(self, prediction_id: str) -> PredictionHistoryItem:
        row = get_db().get_prediction(prediction_id)
        if not row:
            raise NotFoundError(f"Prediction {prediction_id} not found")
        return self._to_history(row)

    def _to_history(self, row: Dict[str, Any]) -> PredictionHistoryItem:
        created = row.get("created_at")
        if isinstance(created, str):
            from datetime import datetime

            created_at = datetime.fromisoformat(created.replace("Z", "+00:00"))
        else:
            created_at = created or utcnow()
        return PredictionHistoryItem(
            id=str(row["id"]),
            created_at=created_at,
            crop_type=row["crop_type"],
            soil_type=row["soil_type"],
            fertilizer_type=row["fertilizer_type"],
            predicted_n=float(row["predicted_n"]),
            predicted_p=float(row["predicted_p"]),
            predicted_k=float(row["predicted_k"]),
            application_rate=float(row["application_rate"]),
            growth_stage=row.get("growth_stage"),
            irrigation_type=row.get("irrigation_type"),
            soil_ph=row.get("soil_ph"),
            soil_moisture_level=row.get("soil_moisture_level"),
            land_size=row.get("land_size"),
            land_unit=row.get("land_unit"),
            land_area_ha=row.get("land_area_ha"),
            total_fertilizer_kg=row.get("total_fertilizer_kg"),
            total_fertilizer_g=row.get("total_fertilizer_g"),
            raw=row,
        )
