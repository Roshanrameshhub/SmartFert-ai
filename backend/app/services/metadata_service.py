from __future__ import annotations

from functools import lru_cache
from typing import Dict, List, Optional, Set

import pandas as pd

from app.core.config import Settings, get_settings
from app.core.errors import InvalidCategoryError
from app.schemas.metadata import MetadataResponse

FALLBACK = {
    "crop_types": ["Citrus", "Corn", "Rice", "Vegetable", "Wheat"],
    "soil_types": ["Sandy", "Loamy", "Clay"],
    "soil_moisture_levels": ["Low", "Medium", "High"],
    "growth_stages": ["Initial", "Mid", "Late"],
    "irrigation_types": ["Flood", "Sprinkler", "Drip"],
    "fertilizer_types": ["Urea", "NK", "NPK", "PK"],
}


@lru_cache
def _load_categories(dataset_path: str) -> Dict[str, List[str]]:
    try:
        df = pd.read_csv(dataset_path)
        out: Dict[str, List[str]] = {}
        mapping = {
            "crop_types": "Crop_Type",
            "soil_types": "Soil_Type",
            "soil_moisture_levels": "Soil_Moisture_Level",
            "growth_stages": "Growth_Stage",
            "irrigation_types": "Irrigation_Type",
            "fertilizer_types": "Fertilizer_Type",
        }
        for key, col in mapping.items():
            if col in df.columns:
                out[key] = sorted(df[col].dropna().astype(str).unique().tolist())
            else:
                out[key] = FALLBACK[key]
        return out
    except Exception:  # noqa: BLE001
        return FALLBACK


class MetadataService:
    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def get_metadata(self) -> MetadataResponse:
        cats = _load_categories(str(self.settings.dataset_file))
        return MetadataResponse(**cats)

    def validate_categories(
        self,
        *,
        crop_type: str,
        soil_type: str,
        growth_stage: str,
        irrigation_type: str,
        fertilizer_type: str,
        soil_moisture_level: Optional[str] = None,
    ) -> None:
        meta = self.get_metadata()
        checks = {
            "crop_type": (crop_type, meta.crop_types),
            "soil_type": (soil_type, meta.soil_types),
            "growth_stage": (growth_stage, meta.growth_stages),
            "irrigation_type": (irrigation_type, meta.irrigation_types),
            "fertilizer_type": (fertilizer_type, meta.fertilizer_types),
        }
        if soil_moisture_level is not None:
            checks["soil_moisture_level"] = (soil_moisture_level, meta.soil_moisture_levels)
        for name, (value, allowed) in checks.items():
            if value not in allowed:
                raise InvalidCategoryError(
                    f"Invalid {name} '{value}'. Allowed: {', '.join(allowed)}"
                )
