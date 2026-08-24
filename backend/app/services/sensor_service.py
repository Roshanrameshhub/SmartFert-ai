from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set
from uuid import uuid4

from fastapi import WebSocket

from app.core.config import Settings, get_settings
from app.core.errors import SensorUnavailableError
from app.db.database import get_db, utcnow
from app.schemas.sensor import (
    PhStatus,
    SensorHistoryPoint,
    SensorLatestResponse,
    SensorReadingCreate,
    SensorReadingResponse,
)
from app.services.moisture_classifier import classify_soil_moisture


class SensorHub:
    """Fan-out latest readings to WebSocket subscribers."""

    def __init__(self) -> None:
        self._subs: Dict[str, Set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, device_id: str, ws: WebSocket) -> None:
        await ws.accept()
        async with self._lock:
            self._subs.setdefault(device_id, set()).add(ws)

    async def disconnect(self, device_id: str, ws: WebSocket) -> None:
        async with self._lock:
            if device_id in self._subs:
                self._subs[device_id].discard(ws)

    async def broadcast(self, device_id: str, payload: Dict[str, Any]) -> None:
        async with self._lock:
            sockets = list(self._subs.get(device_id, set()))
        dead: List[WebSocket] = []
        for ws in sockets:
            try:
                await ws.send_json(payload)
            except Exception:  # noqa: BLE001
                dead.append(ws)
        for ws in dead:
            await self.disconnect(device_id, ws)


sensor_hub = SensorHub()


def _parse_ts(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, str):
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    return utcnow()


class SensorService:
    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def ingest(self, payload: SensorReadingCreate) -> SensorReadingResponse:
        level = classify_soil_moisture(payload.soil_moisture, self.settings)
        now = utcnow().isoformat()
        row = {
            "id": str(uuid4()),
            "device_id": payload.device_id,
            "temperature": payload.temperature,
            "humidity": payload.humidity,
            "soil_moisture": payload.soil_moisture,
            "soil_moisture_level": level,
            "ph": payload.ph,
            "created_at": now,
        }
        saved = get_db().save_sensor_reading(row)
        return self._to_response(saved)

    def latest(self, device_id: Optional[str] = None) -> SensorLatestResponse:
        device_id = device_id or self.settings.esp32_device_id
        row = get_db().get_latest_sensor(device_id)

        if row is None and self.settings.demo_mode:
            # Explicit demo path — never mixed with real readings.
            demo = {
                "device_id": device_id,
                "temperature": 29.5,
                "humidity": 72.0,
                "soil_moisture": 54.0,
                "soil_moisture_level": classify_soil_moisture(54.0, self.settings),
                "ph": None,
                "created_at": utcnow().isoformat(),
            }
            return self._to_latest(demo, connected=True, is_live=False, demo=True)

        if row is None:
            return SensorLatestResponse(
                connected=False,
                is_live=False,
                isLive=False,
                ph_detail=PhStatus(value=None, status="unavailable"),
            )

        ts = _parse_ts(row.get("created_at"))
        age = int((utcnow() - ts).total_seconds())
        connected = age <= self.settings.device_offline_seconds
        return self._to_latest(row, connected=connected, is_live=connected, demo=False, age=age)

    def history(self, device_id: Optional[str] = None, limit: int = 48) -> List[SensorHistoryPoint]:
        device_id = device_id or self.settings.esp32_device_id
        rows = get_db().get_sensor_history(device_id, limit=limit)
        if not rows and self.settings.demo_mode:
            now = utcnow()
            points: List[SensorHistoryPoint] = []
            for i in range(limit - 1, -1, -1):
                t = now.timestamp() - i * 3600
                dt = datetime.fromtimestamp(t, tz=timezone.utc)
                points.append(
                    SensorHistoryPoint(
                        time=dt.strftime("%H:%M"),
                        temperature=round(28 + (i % 5) * 0.4, 1),
                        humidity=60 + (i % 7),
                        soilMoisture=40 + (i % 6),
                        ph=None,
                        timestamp=dt,
                    )
                )
            return points

        points = []
        for row in rows:
            ts = _parse_ts(row.get("created_at"))
            points.append(
                SensorHistoryPoint(
                    time=ts.strftime("%H:%M"),
                    temperature=float(row["temperature"]),
                    humidity=float(row["humidity"]),
                    soilMoisture=float(row["soil_moisture"]),
                    ph=row.get("ph"),
                    timestamp=ts,
                )
            )
        return points

    def require_latest_for_prediction(self, device_id: Optional[str] = None) -> Dict[str, Any]:
        device_id = device_id or self.settings.esp32_device_id
        row = get_db().get_latest_sensor(device_id)

        if row is None and self.settings.demo_mode:
            return {
                "device_id": device_id,
                "temperature": 29.5,
                "humidity": 72.0,
                "soil_moisture": 54.0,
                "soil_moisture_level": classify_soil_moisture(54.0, self.settings),
                "ph": None,
                "created_at": utcnow().isoformat(),
                "_source": "demo",
            }

        if row is None:
            raise SensorUnavailableError("No ESP32 sensor readings available")

        ts = _parse_ts(row.get("created_at"))
        age = (utcnow() - ts).total_seconds()
        if age > self.settings.device_offline_seconds and not self.settings.demo_mode:
            raise SensorUnavailableError("ESP32 offline — latest reading is stale")

        row = dict(row)
        row["_source"] = "esp32"
        return row

    def _to_response(self, row: Dict[str, Any]) -> SensorReadingResponse:
        ph = row.get("ph")
        return SensorReadingResponse(
            id=str(row.get("id")) if row.get("id") else None,
            device_id=row["device_id"],
            temperature=float(row["temperature"]),
            humidity=float(row["humidity"]),
            soil_moisture=float(row["soil_moisture"]),
            soil_moisture_level=row.get("soil_moisture_level")
            or classify_soil_moisture(float(row["soil_moisture"]), self.settings),
            ph=ph,
            ph_status=PhStatus(
                value=ph,
                status="ok" if ph is not None else "unavailable",
            ),
            timestamp=_parse_ts(row.get("created_at")),
            source="esp32",
        )

    def _to_latest(
        self,
        row: Dict[str, Any],
        *,
        connected: bool,
        is_live: bool,
        demo: bool,
        age: int = 0,
    ) -> SensorLatestResponse:
        ph = row.get("ph")
        level = row.get("soil_moisture_level") or classify_soil_moisture(
            float(row["soil_moisture"]), self.settings
        )
        return SensorLatestResponse(
            temperature=float(row["temperature"]),
            humidity=float(row["humidity"]),
            soil_moisture=float(row["soil_moisture"]),
            soil_moisture_level=level,
            ph=ph,
            ph_detail=PhStatus(value=ph, status="ok" if ph is not None else "unavailable"),
            device_id=row.get("device_id"),
            timestamp=_parse_ts(row.get("created_at")),
            is_live=is_live and not demo,
            connected=connected,
            last_updated_seconds=age,
            soilPh=ph,
            soilMoisture=float(row["soil_moisture"]),
            isLive=is_live and not demo,
            lastUpdatedSeconds=age,
        )
