from typing import Optional

from pydantic import BaseModel, Field


class WeatherValue(BaseModel):
    value: Optional[float] = None
    source: str = "weather_api"
    unit: Optional[str] = None


class WeatherResponse(BaseModel):
    rainfall: WeatherValue
    wind_speed: WeatherValue
    latitude: float
    longitude: float
    provider: str
    is_live: bool = True
    # Frontend-compatible aliases
    rainfall_mm: Optional[float] = None
    windSpeed: Optional[float] = None
    isLive: bool = True
