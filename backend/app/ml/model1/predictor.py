from __future__ import annotations

from typing import Any, Dict

import pandas as pd

from app.core.errors import PredictionFailedError
from app.ml.model_manager import model_manager

MODEL1_FEATURES = ["label", "temperature", "humidity", "ph", "rainfall"]


def predict_npk(
    *,
    label: str,
    temperature: float,
    humidity: float,
    ph: float,
    rainfall: float,
) -> Dict[str, float]:
    """Run Model 1 pipeline (model_npk.pkl). Feature names/order match the notebook."""
    model_manager.require_ready()
    frame = pd.DataFrame(
        [
            {
                "label": label,
                "temperature": temperature,
                "humidity": humidity,
                "ph": ph,
                "rainfall": rainfall,
            }
        ],
        columns=MODEL1_FEATURES,
    )
    try:
        pred = model_manager.model_npk.predict(frame)
    except Exception as exc:  # noqa: BLE001
        raise PredictionFailedError(f"Model 1 prediction failed: {exc}") from exc

    row = pred[0]
    return {
        "predicted_n": float(row[0]),
        "predicted_p": float(row[1]),
        "predicted_k": float(row[2]),
    }
