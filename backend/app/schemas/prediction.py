from datetime import datetime
from typing import Any, Dict, Literal, Optional

from pydantic import BaseModel, Field, field_validator

LandUnit = Literal["m2", "acre", "hectare", "cent"]


class PredictionRequest(BaseModel):
    crop_type: str
    soil_type: str
    soil_ph: Optional[float] = Field(default=None, ge=0, le=14)
    growth_stage: str
    irrigation_type: str
    fertilizer_type: str
    land_size: float = Field(..., gt=0, description="Farm land size in land_unit")
    land_unit: LandUnit
    device_id: Optional[str] = None

    @field_validator("land_size")
    @classmethod
    def land_size_must_be_positive(cls, value: float) -> float:
        if value is None or value <= 0:
            raise ValueError("land_size must be a number greater than 0")
        return float(value)


class Model1Result(BaseModel):
    predicted_n: float
    predicted_p: float
    predicted_k: float


class Model2Result(BaseModel):
    application_rate: float


class LandFertilizerResult(BaseModel):
    """Post–Model 2 land scaling (backend-owned; not an ML output)."""

    application_rate_kg_ha: float
    land_size: float
    land_unit: LandUnit
    land_area_ha: float
    total_fertilizer_kg: float
    total_fertilizer_g: float


class PredictionInputs(BaseModel):
    crop_type: str
    soil_type: str
    soil_ph: float
    rainfall: float
    temperature: float
    humidity: float
    wind_speed: float
    soil_moisture_level: str
    growth_stage: str
    irrigation_type: str
    fertilizer_type: str
    land_size: float
    land_unit: LandUnit


class PredictionSources(BaseModel):
    temperature: str
    humidity: str
    soil_moisture: str
    ph: str
    rainfall: str
    wind_speed: str


class PredictionResponse(BaseModel):
    prediction_id: str
    model1: Model1Result
    model2: Model2Result
    land: LandFertilizerResult
    inputs: PredictionInputs
    sources: PredictionSources
    created_at: datetime
    # Frontend-compatible aliases
    Predicted_N: Optional[float] = None
    Predicted_P: Optional[float] = None
    Predicted_K: Optional[float] = None
    Application_Rate: Optional[float] = None
    Unit: str = "kg/ha"
    application_rate_kg_ha: Optional[float] = None
    land_size: Optional[float] = None
    land_unit: Optional[LandUnit] = None
    land_area_ha: Optional[float] = None
    total_fertilizer_kg: Optional[float] = None
    total_fertilizer_g: Optional[float] = None


class PredictionHistoryItem(BaseModel):
    id: str
    created_at: datetime
    crop_type: str
    soil_type: str
    fertilizer_type: str
    predicted_n: float
    predicted_p: float
    predicted_k: float
    application_rate: float
    growth_stage: Optional[str] = None
    irrigation_type: Optional[str] = None
    soil_ph: Optional[float] = None
    soil_moisture_level: Optional[str] = None
    land_size: Optional[float] = None
    land_unit: Optional[str] = None
    land_area_ha: Optional[float] = None
    total_fertilizer_kg: Optional[float] = None
    total_fertilizer_g: Optional[float] = None
    raw: Optional[Dict[str, Any]] = None
