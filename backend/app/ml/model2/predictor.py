from __future__ import annotations

from typing import Dict

import pandas as pd

from app.core.errors import PredictionFailedError
from app.ml.model_manager import model_manager

MODEL2_FEATURES = [
    "Crop_Type",
    "Soil_Type",
    "Soil_pH",
    "Rainfall",
    "Temperature",
    "Humidity",
    "Wind_Speed",
    "Soil_Moisture_Level",
    "Growth_Stage",
    "Irrigation_Type",
    "Predicted_N",
    "Predicted_P",
    "Predicted_K",
    "Fertilizer_Type",
]


def predict_application_rate(
    *,
    crop_type: str,
    soil_type: str,
    soil_ph: float,
    rainfall: float,
    temperature: float,
    humidity: float,
    wind_speed: float,
    soil_moisture_level: str,
    growth_stage: str,
    irrigation_type: str,
    predicted_n: float,
    predicted_p: float,
    predicted_k: float,
    fertilizer_type: str,
) -> float:
    """Run Model 2 pipeline. N/P/K must come from Model 1 in the normal flow."""
    model_manager.require_ready()
    frame = pd.DataFrame(
        [
            {
                "Crop_Type": crop_type,
                "Soil_Type": soil_type,
                "Soil_pH": soil_ph,
                "Rainfall": rainfall,
                "Temperature": temperature,
                "Humidity": humidity,
                "Wind_Speed": wind_speed,
                "Soil_Moisture_Level": soil_moisture_level,
                "Growth_Stage": growth_stage,
                "Irrigation_Type": irrigation_type,
                "Predicted_N": predicted_n,
                "Predicted_P": predicted_p,
                "Predicted_K": predicted_k,
                "Fertilizer_Type": fertilizer_type,
            }
        ],
        columns=MODEL2_FEATURES,
    )
    try:
        pred = model_manager.model_application_rate.predict(frame)
    except Exception as exc:  # noqa: BLE001
        raise PredictionFailedError(f"Model 2 prediction failed: {exc}") from exc
    return float(pred[0])
