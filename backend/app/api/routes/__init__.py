from fastapi import APIRouter

from app.api.routes import (
    devices,
    dispenser,
    health,
    metadata,
    predictions,
    sensors,
    weather,
    ws,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(sensors.router)
api_router.include_router(weather.router)
api_router.include_router(predictions.router)
api_router.include_router(devices.router)
api_router.include_router(dispenser.router)
api_router.include_router(metadata.router)
api_router.include_router(ws.router)
