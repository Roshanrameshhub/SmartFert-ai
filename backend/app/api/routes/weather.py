from typing import Optional

from fastapi import APIRouter, Query

from app.schemas.weather import WeatherResponse
from app.services.weather_service import WeatherService

router = APIRouter(prefix="/api/weather", tags=["weather"])


@router.get("", response_model=WeatherResponse)
@router.get("/current", response_model=WeatherResponse)
async def get_weather(
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
):
    return await WeatherService().get_weather(lat=lat, lon=lon)
