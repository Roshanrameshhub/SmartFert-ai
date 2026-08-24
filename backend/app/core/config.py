from functools import lru_cache
from pathlib import Path
from typing import Optional

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    demo_mode: bool = True

    database_url: Optional[str] = None
    supabase_url: Optional[str] = None
    supabase_anon_key: Optional[str] = None
    supabase_service_role_key: Optional[str] = None

    weather_api_key: Optional[str] = None
    weather_lat: float = 11.1271
    weather_lon: float = 78.6569
    weather_provider: str = "open_meteo"

    frontend_url: str = "http://localhost:5173"

    soil_moisture_low_max: float = 30.0
    soil_moisture_medium_max: float = 70.0

    esp32_device_id: str = "esp32-001"
    esp32_base_url: Optional[str] = None
    device_offline_seconds: int = 120

    servo_closed_angle: Optional[float] = None
    servo_open_angle: Optional[float] = None
    dispenser_calibration: Optional[str] = None

    model_npk_path: str = "ml_artifacts/model_npk.pkl"
    model_application_rate_path: str = "ml_artifacts/model_application_rate.pkl"
    dataset_path: str = "ml_artifacts/AgroFertilizerLossF.csv"

    host: str = "0.0.0.0"
    port: int = 8000
    request_max_bytes: int = Field(default=1_048_576)

    @property
    def model_npk_file(self) -> Path:
        path = Path(self.model_npk_path)
        return path if path.is_absolute() else BACKEND_ROOT / path

    @property
    def model_application_rate_file(self) -> Path:
        path = Path(self.model_application_rate_path)
        return path if path.is_absolute() else BACKEND_ROOT / path

    @property
    def dataset_file(self) -> Path:
        path = Path(self.dataset_path)
        return path if path.is_absolute() else BACKEND_ROOT / path

    @property
    def supabase_configured(self) -> bool:
        return bool(self.supabase_url and self.supabase_service_role_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()
