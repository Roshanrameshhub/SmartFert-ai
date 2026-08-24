from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field

DispenserStatus = Literal[
    "PENDING",
    "SENDING",
    "DISPENSING",
    "COMPLETED",
    "FAILED",
    "TIMEOUT",
    "DEVICE_OFFLINE",
]


class DispenseRequest(BaseModel):
    prediction_id: str = Field(..., min_length=1)
    device_id: Optional[str] = None


class DispenseResponse(BaseModel):
    id: str
    prediction_id: str
    fertilizer_type: str
    target_application_rate: float
    actual_dispensed_amount: Optional[float] = None
    status: DispenserStatus
    message: str
    demo: bool = False
    created_at: datetime
    completed_at: Optional[datetime] = None
    # Frontend-compatible
    success: bool = False


class DeviceResponse(BaseModel):
    device_id: str
    name: Optional[str] = None
    status: Literal["Online", "Offline"]
    last_seen: Optional[datetime] = None
    temperature: Optional[float] = None
    humidity: Optional[float] = None
    soil_moisture: Optional[float] = None
    ph: Optional[float] = None


class HardwareStatusResponse(BaseModel):
    esp32Connected: bool
    servoReady: bool
    dispenserStandby: bool
