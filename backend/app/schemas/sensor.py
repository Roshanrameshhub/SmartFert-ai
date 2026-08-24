from datetime import datetime
from typing import Any, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class SensorReadingCreate(BaseModel):
    device_id: str = Field(..., min_length=1, max_length=128)
    temperature: float
    humidity: float = Field(..., ge=0, le=100)
    soil_moisture: float = Field(..., ge=0, le=100)
    ph: Optional[float] = Field(default=None, ge=0, le=14)


class PhStatus(BaseModel):
    value: Optional[float] = None
    status: Literal["ok", "unavailable"] = "unavailable"


class SensorReadingResponse(BaseModel):
    id: Optional[str] = None
    device_id: str
    temperature: float
    humidity: float
    soil_moisture: float
    soil_moisture_level: str
    ph: Optional[float] = None
    ph_status: Optional[PhStatus] = None
    timestamp: datetime
    source: str = "esp32"


class SensorLatestResponse(BaseModel):
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    soil_moisture: Optional[float] = None
    soil_moisture_level: Optional[str] = None
    ph: Optional[float] = None
    ph_detail: PhStatus = Field(default_factory=lambda: PhStatus())
    device_id: Optional[str] = None
    timestamp: Optional[datetime] = None
    is_live: bool = False
    connected: bool = False
    last_updated_seconds: Optional[int] = None
    # Frontend-compatible aliases
    soilPh: Optional[float] = None
    soilMoisture: Optional[float] = None
    isLive: bool = False
    lastUpdatedSeconds: Optional[int] = None


class SensorHistoryPoint(BaseModel):
    time: str
    temperature: float
    humidity: float
    soilMoisture: float
    ph: Optional[float] = None
    timestamp: Optional[datetime] = None
