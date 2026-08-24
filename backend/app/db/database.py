from __future__ import annotations

import json
import logging
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional
from uuid import uuid4

from app.core.config import BACKEND_ROOT, Settings

logger = logging.getLogger(__name__)


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class LocalStore:
    """JSON-backed store used when Supabase is not configured."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self._lock = threading.Lock()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self._write(
                {
                    "sensor_readings": [],
                    "prediction_runs": [],
                    "devices": {},
                    "dispenser_operations": [],
                }
            )

    def _read(self) -> Dict[str, Any]:
        with self.path.open("r", encoding="utf-8") as fh:
            return json.load(fh)

    def _write(self, data: Dict[str, Any]) -> None:
        with self.path.open("w", encoding="utf-8") as fh:
            json.dump(data, fh, indent=2, default=str)

    def insert_sensor_reading(self, row: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            data = self._read()
            data["sensor_readings"].append(row)
            data["sensor_readings"] = data["sensor_readings"][-500:]
            device_id = row["device_id"]
            data["devices"][device_id] = {
                "id": data["devices"].get(device_id, {}).get("id", str(uuid4())),
                "device_id": device_id,
                "name": data["devices"].get(device_id, {}).get("name", device_id),
                "status": "Online",
                "last_seen": row["created_at"],
                "created_at": data["devices"].get(device_id, {}).get(
                    "created_at", row["created_at"]
                ),
            }
            self._write(data)
            return row

    def latest_sensor(self, device_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        with self._lock:
            data = self._read()
            rows = data["sensor_readings"]
            if device_id:
                rows = [r for r in rows if r.get("device_id") == device_id]
            return rows[-1] if rows else None

    def sensor_history(
        self, device_id: Optional[str] = None, limit: int = 50
    ) -> List[Dict[str, Any]]:
        with self._lock:
            data = self._read()
            rows = data["sensor_readings"]
            if device_id:
                rows = [r for r in rows if r.get("device_id") == device_id]
            return rows[-limit:]

    def insert_prediction(self, row: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            data = self._read()
            data["prediction_runs"].insert(0, row)
            data["prediction_runs"] = data["prediction_runs"][:200]
            self._write(data)
            return row

    def list_predictions(self, limit: int = 50) -> List[Dict[str, Any]]:
        with self._lock:
            return self._read()["prediction_runs"][:limit]

    def get_prediction(self, prediction_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            for row in self._read()["prediction_runs"]:
                if row.get("id") == prediction_id:
                    return row
            return None

    def list_devices(self) -> List[Dict[str, Any]]:
        with self._lock:
            return list(self._read()["devices"].values())

    def get_device(self, device_id: str) -> Optional[Dict[str, Any]]:
        with self._lock:
            return self._read()["devices"].get(device_id)

    def insert_dispenser_op(self, row: Dict[str, Any]) -> Dict[str, Any]:
        with self._lock:
            data = self._read()
            data["dispenser_operations"].insert(0, row)
            self._write(data)
            return row

    def update_dispenser_op(self, op_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        with self._lock:
            data = self._read()
            for row in data["dispenser_operations"]:
                if row.get("id") == op_id:
                    row.update(updates)
                    self._write(data)
                    return row
            return None


class Database:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.local = LocalStore(BACKEND_ROOT / "data" / "local_store.json")
        self._supabase = None
        if settings.supabase_configured:
            try:
                from supabase import create_client

                self._supabase = create_client(
                    settings.supabase_url,  # type: ignore[arg-type]
                    settings.supabase_service_role_key,  # type: ignore[arg-type]
                )
                logger.info("Supabase client configured")
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase init failed, using local store: %s", exc)
                self._supabase = None

    @property
    def using_supabase(self) -> bool:
        return self._supabase is not None

    def health(self) -> Dict[str, str]:
        if self._supabase is None:
            return {"storage": "local", "status": "ok"}
        try:
            self._supabase.table("devices").select("device_id").limit(1).execute()
            return {"storage": "supabase", "status": "ok"}
        except Exception as exc:  # noqa: BLE001
            return {"storage": "supabase", "status": f"error: {exc}"}

    # ---- sensors ----
    def save_sensor_reading(self, row: Dict[str, Any]) -> Dict[str, Any]:
        if self._supabase is not None:
            try:
                self._supabase.table("devices").upsert(
                    {
                        "device_id": row["device_id"],
                        "name": row["device_id"],
                        "status": "Online",
                        "last_seen": row.get("created_at"),
                    },
                    on_conflict="device_id",
                ).execute()
                res = self._supabase.table("sensor_readings").insert(row).execute()
                if res.data:
                    row = res.data[0]
                return row
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase sensor insert failed, local fallback: %s", exc)
        return self.local.insert_sensor_reading(row)

    def get_latest_sensor(self, device_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        if self._supabase is not None:
            try:
                q = (
                    self._supabase.table("sensor_readings")
                    .select("*")
                    .order("created_at", desc=True)
                    .limit(1)
                )
                if device_id:
                    q = q.eq("device_id", device_id)
                res = q.execute()
                if res.data:
                    return res.data[0]
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase latest sensor failed: %s", exc)
        return self.local.latest_sensor(device_id)

    def get_sensor_history(
        self, device_id: Optional[str] = None, limit: int = 50
    ) -> List[Dict[str, Any]]:
        if self._supabase is not None:
            try:
                q = (
                    self._supabase.table("sensor_readings")
                    .select("*")
                    .order("created_at", desc=True)
                    .limit(limit)
                )
                if device_id:
                    q = q.eq("device_id", device_id)
                res = q.execute()
                rows = list(reversed(res.data or []))
                if rows:
                    return rows
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase sensor history failed: %s", exc)
        return self.local.sensor_history(device_id, limit)

    # ---- predictions ----
    def save_prediction(self, row: Dict[str, Any]) -> Dict[str, Any]:
        if self._supabase is not None:
            try:
                res = self._supabase.table("prediction_runs").insert(row).execute()
                if res.data:
                    return res.data[0]
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase prediction insert failed: %s", exc)
        return self.local.insert_prediction(row)

    def list_predictions(self, limit: int = 50) -> List[Dict[str, Any]]:
        if self._supabase is not None:
            try:
                res = (
                    self._supabase.table("prediction_runs")
                    .select("*")
                    .order("created_at", desc=True)
                    .limit(limit)
                    .execute()
                )
                if res.data is not None:
                    return res.data
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase list predictions failed: %s", exc)
        return self.local.list_predictions(limit)

    def get_prediction(self, prediction_id: str) -> Optional[Dict[str, Any]]:
        if self._supabase is not None:
            try:
                res = (
                    self._supabase.table("prediction_runs")
                    .select("*")
                    .eq("id", prediction_id)
                    .limit(1)
                    .execute()
                )
                if res.data:
                    return res.data[0]
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase get prediction failed: %s", exc)
        return self.local.get_prediction(prediction_id)

    # ---- devices ----
    def list_devices(self) -> List[Dict[str, Any]]:
        if self._supabase is not None:
            try:
                res = self._supabase.table("devices").select("*").execute()
                if res.data is not None:
                    return res.data
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase list devices failed: %s", exc)
        return self.local.list_devices()

    def get_device(self, device_id: str) -> Optional[Dict[str, Any]]:
        if self._supabase is not None:
            try:
                res = (
                    self._supabase.table("devices")
                    .select("*")
                    .eq("device_id", device_id)
                    .limit(1)
                    .execute()
                )
                if res.data:
                    return res.data[0]
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase get device failed: %s", exc)
        return self.local.get_device(device_id)

    # ---- dispenser ----
    def save_dispenser_op(self, row: Dict[str, Any]) -> Dict[str, Any]:
        if self._supabase is not None:
            try:
                res = self._supabase.table("dispenser_operations").insert(row).execute()
                if res.data:
                    return res.data[0]
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase dispenser insert failed: %s", exc)
        return self.local.insert_dispenser_op(row)

    def update_dispenser_op(self, op_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        if self._supabase is not None:
            try:
                res = (
                    self._supabase.table("dispenser_operations")
                    .update(updates)
                    .eq("id", op_id)
                    .execute()
                )
                if res.data:
                    return res.data[0]
            except Exception as exc:  # noqa: BLE001
                logger.warning("Supabase dispenser update failed: %s", exc)
        return self.local.update_dispenser_op(op_id, updates)


db: Optional[Database] = None


def init_db(settings: Settings) -> Database:
    global db
    db = Database(settings)
    return db


def get_db() -> Database:
    if db is None:
        raise RuntimeError("Database not initialized")
    return db
