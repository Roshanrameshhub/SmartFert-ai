from typing import List

from fastapi import APIRouter

from app.schemas.dispenser import DeviceResponse
from app.services.device_service import DeviceService

router = APIRouter(prefix="/api/devices", tags=["devices"])


@router.get("", response_model=List[DeviceResponse])
def list_devices():
    return DeviceService().list_devices()


@router.get("/{device_id}", response_model=DeviceResponse)
def get_device(device_id: str):
    return DeviceService().get_device(device_id)
