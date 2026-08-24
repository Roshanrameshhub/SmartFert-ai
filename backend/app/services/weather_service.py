from __future__ import annotations

import logging
from typing import Optional, Tuple

import httpx

from app.core.config import Settings, get_settings
from app.core.errors import WeatherUnavailableError
from app.schemas.weather import WeatherResponse, WeatherValue

logger = logging.getLogger(__name__)


class WeatherService:
    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    async def get_weather(
        self,
        lat: Optional[float] = None,
        lon: Optional[float] = None,
    ) -> WeatherResponse:
        lat = lat if lat is not None else self.settings.weather_lat
        lon = lon if lon is not None else self.settings.weather_lon

        if self.settings.demo_mode:
            # Explicit demo — never mixed with live weather_api values.
            rainfall = 120.0
            wind = 12.0
            return WeatherResponse(
                rainfall=WeatherValue(value=rainfall, source="demo"),
                wind_speed=WeatherValue(value=wind, source="demo"),
                latitude=lat,
                longitude=lon,
                provider="demo",
                is_live=False,
                rainfall_mm=rainfall,
                windSpeed=wind,
                isLive=False,
            )

        try:
            if self.settings.weather_provider == "openweather" and self.settings.weather_api_key:
                rainfall, wind, provider = await self._openweather(lat, lon)
            else:
                rainfall, wind, provider = await self._open_meteo(lat, lon)
        except WeatherUnavailableError:
            raise
        except Exception as exc:  # noqa: BLE001
            raise WeatherUnavailableError(f"Weather API failure: {exc}") from exc

        return WeatherResponse(
            rainfall=WeatherValue(value=rainfall, source="weather_api"),
            wind_speed=WeatherValue(value=wind, source="weather_api"),
            latitude=lat,
            longitude=lon,
            provider=provider,
            is_live=True,
            rainfall_mm=rainfall,
            windSpeed=wind,
            isLive=True,
        )

    async def _open_meteo(self, lat: float, lon: float) -> Tuple[float, float, str]:
        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude": lat,
            "longitude": lon,
            "current": "precipitation,wind_speed_10m",
            "daily": "precipitation_sum",
            "timezone": "auto",
            "forecast_days": 1,
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()

        daily = data.get("daily", {})
        precip_list = daily.get("precipitation_sum") or []
        rainfall = float(precip_list[0]) if precip_list else float(
            (data.get("current") or {}).get("precipitation") or 0.0
        )
        wind = float((data.get("current") or {}).get("wind_speed_10m") or 0.0)
        # Open-Meteo wind is km/h; Model 2 training data Wind_Speed is modest numeric —
        # keep km/h as returned (dataset values ~1–10 scale may differ; still real API data).
        return rainfall, wind, "open_meteo"

    async def _openweather(self, lat: float, lon: float) -> Tuple[float, float, str]:
        url = "https://api.openweathermap.org/data/2.5/weather"
        params = {
            "lat": lat,
            "lon": lon,
            "appid": self.settings.weather_api_key,
            "units": "metric",
        }
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
        rain = data.get("rain") or {}
        rainfall = float(rain.get("1h") or rain.get("3h") or 0.0)
        wind = float((data.get("wind") or {}).get("speed") or 0.0)
        return rainfall, wind, "openweather"
