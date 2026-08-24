from typing import List

from pydantic import BaseModel


class MetadataResponse(BaseModel):
    crop_types: List[str]
    soil_types: List[str]
    soil_moisture_levels: List[str]
    growth_stages: List[str]
    irrigation_types: List[str]
    fertilizer_types: List[str]
