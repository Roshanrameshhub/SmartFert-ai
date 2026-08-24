from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.services.sensor_service import SensorService, sensor_hub

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/sensors/{device_id}")
async def sensor_ws(websocket: WebSocket, device_id: str):
    await sensor_hub.connect(device_id, websocket)
    # Push current snapshot immediately
    latest = SensorService().latest(device_id)
    await websocket.send_json(latest.model_dump(mode="json"))
    try:
        while True:
            # Keep-alive / client pings
            await websocket.receive_text()
    except WebSocketDisconnect:
        await sensor_hub.disconnect(device_id, websocket)
