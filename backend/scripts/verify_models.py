"""Verify backend predictors match joblib-loaded artifacts (no retrain)."""

from __future__ import annotations

import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))
ART = BACKEND_ROOT / "ml_artifacts"
TOL = 1e-6


def main() -> int:
    from app.core.config import get_settings
    from app.ml.model_manager import model_manager
    from app.ml.model1.predictor import predict_npk
    from app.ml.model2.predictor import predict_application_rate

    m1 = joblib.load(ART / "model_npk.pkl")
    m2 = joblib.load(ART / "model_application_rate.pkl")
    settings = get_settings()
    model_manager.load(settings)

    sample1 = pd.DataFrame(
        [
            {
                "label": "rice",
                "temperature": 25.0,
                "humidity": 80.0,
                "ph": 6.5,
                "rainfall": 200.0,
            }
        ]
    )
    expected1 = m1.predict(sample1)[0]
    got1 = predict_npk(
        label="rice",
        temperature=25.0,
        humidity=80.0,
        ph=6.5,
        rainfall=200.0,
    )
    d1 = [
        abs(got1["predicted_n"] - expected1[0]),
        abs(got1["predicted_p"] - expected1[1]),
        abs(got1["predicted_k"] - expected1[2]),
    ]
    print("Model1 diffs:", d1)
    if max(d1) > TOL:
        print("FAIL Model1")
        return 1

    agro = pd.read_csv(ART / "AgroFertilizerLossF.csv").iloc[:1].copy()
    npk = m1.predict(
        pd.DataFrame(
            {
                "label": agro["Crop_Type"],
                "temperature": agro["Temperature"],
                "humidity": agro["Humidity"],
                "ph": agro["Soil_pH"],
                "rainfall": agro["Rainfall"],
            }
        )
    )[0]
    agro["Predicted_N"], agro["Predicted_P"], agro["Predicted_K"] = npk
    feats = [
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
    expected2 = float(m2.predict(agro[feats])[0])
    row = agro.iloc[0]
    got2 = predict_application_rate(
        crop_type=row["Crop_Type"],
        soil_type=row["Soil_Type"],
        soil_ph=float(row["Soil_pH"]),
        rainfall=float(row["Rainfall"]),
        temperature=float(row["Temperature"]),
        humidity=float(row["Humidity"]),
        wind_speed=float(row["Wind_Speed"]),
        soil_moisture_level=row["Soil_Moisture_Level"],
        growth_stage=row["Growth_Stage"],
        irrigation_type=row["Irrigation_Type"],
        predicted_n=float(row["Predicted_N"]),
        predicted_p=float(row["Predicted_P"]),
        predicted_k=float(row["Predicted_K"]),
        fertilizer_type=row["Fertilizer_Type"],
    )
    print("Model2 diff:", abs(got2 - expected2), "pred=", got2)
    if abs(got2 - expected2) > TOL:
        print("FAIL Model2")
        return 1

    print("PASS: backend matches joblib artifacts")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
