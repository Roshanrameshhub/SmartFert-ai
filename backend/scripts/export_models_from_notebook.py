"""
Export model_npk.pkl and model_application_rate.pkl using the EXACT
training recipe from Untitled11 (1).ipynb.

Only needed if ml_artifacts/*.pkl are missing. Prefer placing your Colab
exports here instead of re-exporting.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "ml_artifacts"
EXTRACT = ROOT.parent / "_tmp_extract"


def main() -> int:
    ART.mkdir(parents=True, exist_ok=True)
    df1 = pd.read_csv(EXTRACT / "archive7" / "merged_crop_dataset.csv")
    df2 = pd.read_csv(EXTRACT / "archive7" / "standardized_crops.csv")
    df_npk = pd.concat([df1, df2], ignore_index=True)
    features = ["label", "temperature", "humidity", "ph", "rainfall"]
    targets = ["N", "P", "K"]
    X = df_npk[features]
    y = df_npk[targets]
    X_train, _, y_train, _ = train_test_split(X, y, test_size=0.2, random_state=42)
    model1 = Pipeline(
        [
            (
                "preprocessor",
                ColumnTransformer(
                    transformers=[
                        ("cat", OneHotEncoder(handle_unknown="ignore"), ["label"]),
                        ("num", "passthrough", ["temperature", "humidity", "ph", "rainfall"]),
                    ]
                ),
            ),
            (
                "regressor",
                RandomForestRegressor(n_estimators=300, random_state=42, n_jobs=-1),
            ),
        ]
    )
    print("Fitting Model 1...")
    model1.fit(X_train, y_train)
    joblib.dump(model1, ART / "model_npk.pkl")

    agro_src = EXTRACT / "archive6" / "AgroFertilizerLossF.csv"
    agro = pd.read_csv(agro_src)
    agro.to_csv(ART / "AgroFertilizerLossF.csv", index=False)
    npk = model1.predict(
        pd.DataFrame(
            {
                "label": agro["Crop_Type"],
                "temperature": agro["Temperature"],
                "humidity": agro["Humidity"],
                "ph": agro["Soil_pH"],
                "rainfall": agro["Rainfall"],
            }
        )
    )
    agro = agro.copy()
    agro["Predicted_N"] = npk[:, 0]
    agro["Predicted_P"] = npk[:, 1]
    agro["Predicted_K"] = npk[:, 2]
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
    X2 = agro[feats]
    y2 = agro["Application_Rate"]
    X2_train, _, y2_train, _ = train_test_split(X2, y2, test_size=0.2, random_state=42)
    model2 = Pipeline(
        [
            (
                "preprocessor",
                ColumnTransformer(
                    transformers=[
                        (
                            "cat",
                            OneHotEncoder(handle_unknown="ignore"),
                            [
                                "Crop_Type",
                                "Soil_Type",
                                "Soil_Moisture_Level",
                                "Growth_Stage",
                                "Irrigation_Type",
                                "Fertilizer_Type",
                            ],
                        ),
                        (
                            "num",
                            "passthrough",
                            [
                                "Soil_pH",
                                "Rainfall",
                                "Temperature",
                                "Humidity",
                                "Wind_Speed",
                                "Predicted_N",
                                "Predicted_P",
                                "Predicted_K",
                            ],
                        ),
                    ]
                ),
            ),
            (
                "regressor",
                RandomForestRegressor(n_estimators=300, random_state=42, n_jobs=-1),
            ),
        ]
    )
    print("Fitting Model 2...")
    model2.fit(X2_train, y2_train)
    joblib.dump(model2, ART / "model_application_rate.pkl")
    print("Done:", ART)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
