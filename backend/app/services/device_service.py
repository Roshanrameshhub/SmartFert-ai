from datetime import datetime, timezone
from typing import List, Optional

from app.core.config import Settings, get_settings
from app.core.errors import NotFoundError
from app.db.database import get_db, utcnow
from app.schemas.dispenser import DeviceResponse
from app.services.sensor_service import SensorService


class DeviceService:
    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self.sensors = SensorService(self.settings)

    def list_devices(self) -> List[DeviceResponse]:
        devices = get_db().list_devices()
        if not devices and self.settings.demo_mode:
            latest = self.sensors.latest(self.settings.esp32_device_id)
            return [
                DeviceResponse(
                    device_id=self.settings.esp32_device_id,
                    name="SmartFert ESP32",
                    status="Online" if latest.connected else "Offline",
                    last_seen=latest.timestamp,
                    temperature=latest.temperature,
                    humidity=latest.humidity,
                    soil_moisture=latest.soil_moisture,
                    ph=latest.ph,
                )
            ]
        out: List[DeviceResponse] = []
        for d in devices:
            latest = get_db().get_latest_sensor(d["device_id"])
            status = self._status(d.get("last_seen"))
            out.append(
                DeviceResponse(
                    device_id=d["device_id"],
                    name=d.get("name"),
                    status=status,
                    last_seen=self._parse(d.get("last_seen")),
                    temperature=latest.get("temperature") if latest else None,
                    humidity=latest.get("humidity") if latest else None,
                    soil_moisture=latest.get("soil_moisture") if latest else None,
                    ph=latest.get("ph") if latest else None,
                )
            )
        return out

    def get_device(self, device_id: str) -> DeviceResponse:
        d = get_db().get_device(device_id)
        latest = get_db().get_latest_sensor(device_id)
        if d is None and latest is None and not self.settings.demo_mode:
            raise NotFoundError(f"Device {device_id} not found")
        if d is None:
            d = {
                "device_id": device_id,
                "name": device_id,
                "last_seen": latest.get("created_at") if latest else None,
            }
        return DeviceResponse(
            device_id=device_id,
            name=d.get("name"),
            status=self._status(d.get("last_seen")),
            last_seen=self._parse(d.get("last_seen")),
            temperature=latest.get("temperature") if latest else None,
            humidity=latest.get("humidity") if latest else None,
            soil_moisture=latest.get("soil_moisture") if latest else None,
            ph=latest.get("ph") if latest else None,
        )

    def _status(self, last_seen) -> str:
        if not last_seen:
            return "Offline"
        dt = self._parse(last_seen)
        if not dt:
            return "Offline"
        age = (utcnow() - dt).total_seconds()
        return "Online" if age <= self.settings.device_offline_seconds else "Offline"

    def _parse(self, value) -> Optional[datetime]:
        if value is None:
            return None
        if isinstance(value, datetime):
            return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
        return datetime.fromisoformat(str(value).replace("Z", "+00:00"))
