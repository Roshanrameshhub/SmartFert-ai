from typing import List, Optional

from fastapi import APIRouter, BackgroundTasks, Query

from app.schemas.sensor import (
    SensorHistoryPoint,
    SensorLatestResponse,
    SensorReadingCreate,
    SensorReadingResponse,
)
from app.services.sensor_service import SensorService, sensor_hub

router = APIRouter(prefix="/api/sensors", tags=["sensors"])


@router.post("/readings", response_model=SensorReadingResponse)
async def post_sensor_reading(
    payload: SensorReadingCreate,
    background_tasks: BackgroundTasks,
):
    service = SensorService()
    reading = service.ingest(payload)
    background_tasks.add_task(
        sensor_hub.broadcast,
        payload.device_id,
        reading.model_dump(mode="json"),
    )
    return reading


@router.get("/latest", response_model=SensorLatestResponse)
@router.get("/current", response_model=SensorLatestResponse)
def get_latest_sensor(device_id: Optional[str] = Query(default=None)):
    return SensorService().latest(device_id)


@router.get("/history", response_model=List[SensorHistoryPoint])
def get_sensor_history(
    device_id: Optional[str] = Query(default=None),
    limit: int = Query(default=48, ge=1, le=500),
):
    return SensorService().history(device_id, limit=limit)
