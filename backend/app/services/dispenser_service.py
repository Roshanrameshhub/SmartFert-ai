from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from datetime import datetime
from typing import Any, Dict, Optional
from uuid import uuid4

import httpx

from app.core.config import Settings, get_settings
from app.core.errors import DispenserError, NotFoundError
from app.db.database import get_db, utcnow
from app.schemas.dispenser import DispenseRequest, DispenseResponse, HardwareStatusResponse

logger = logging.getLogger(__name__)


class DispenserController(ABC):
    @abstractmethod
    async def dispense(
        self, application_rate: float, fertilizer_type: str, device_id: str
    ) -> Dict[str, Any]:
        raise NotImplementedError


class MockDispenserController(DispenserController):
    async def dispense(
        self, application_rate: float, fertilizer_type: str, device_id: str
    ) -> Dict[str, Any]:
        return {
            "status": "COMPLETED",
            "actual_dispensed_amount": application_rate,
            "message": (
                f"Mock dispense of {application_rate:.2f} for {fertilizer_type} "
                f"on {device_id} (DEMO)"
            ),
            "demo": True,
        }


class ESP32DispenserController(DispenserController):
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    async def dispense(
        self, application_rate: float, fertilizer_type: str, device_id: str
    ) -> Dict[str, Any]:
        base = self.settings.esp32_base_url
        if not base:
            raise DispenserError("ESP32_BASE_URL not configured", code="DEVICE_OFFLINE")

        payload = {
            "device_id": device_id,
            "fertilizer_type": fertilizer_type,
            "application_rate": application_rate,
            "servo_closed_angle": self.settings.servo_closed_angle,
            "servo_open_angle": self.settings.servo_open_angle,
            "calibration": self.settings.dispenser_calibration,
        }
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(f"{base.rstrip('/')}/dispense", json=payload)
                resp.raise_for_status()
                data = resp.json()
        except httpx.TimeoutException as exc:
            raise DispenserError("Dispenser timeout", code="TIMEOUT") from exc
        except Exception as exc:  # noqa: BLE001
            raise DispenserError(f"Dispenser offline: {exc}", code="DEVICE_OFFLINE") from exc

        # Never mark COMPLETED unless ESP32 confirms.
        status = str(data.get("status", "FAILED")).upper()
        if status not in {
            "PENDING",
            "SENDING",
            "DISPENSING",
            "COMPLETED",
            "FAILED",
            "TIMEOUT",
            "DEVICE_OFFLINE",
        }:
            status = "FAILED"
        return {
            "status": status,
            "actual_dispensed_amount": data.get("actual_dispensed_amount"),
            "message": data.get("message", "ESP32 response received"),
            "demo": False,
        }


def get_dispenser_controller(settings: Settings) -> DispenserController:
    if settings.demo_mode or not settings.esp32_base_url:
        return MockDispenserController()
    return ESP32DispenserController(settings)


class DispenserService:
    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()
        self.controller = get_dispenser_controller(self.settings)

    async def dispense(self, req: DispenseRequest) -> DispenseResponse:
        prediction = get_db().get_prediction(req.prediction_id)
        if not prediction:
            raise NotFoundError(f"Prediction {req.prediction_id} not found")

        device_id = req.device_id or self.settings.esp32_device_id
        op_id = str(uuid4())
        created = utcnow()
        row = {
            "id": op_id,
            "prediction_id": req.prediction_id,
            "fertilizer_type": prediction["fertilizer_type"],
            "target_application_rate": float(prediction["application_rate"]),
            "actual_dispensed_amount": None,
            "status": "PENDING",
            "created_at": created.isoformat(),
            "completed_at": None,
        }
        get_db().save_dispenser_op(row)
        get_db().update_dispenser_op(op_id, {"status": "SENDING"})

        try:
            get_db().update_dispenser_op(op_id, {"status": "DISPENSING"})
            result = await self.controller.dispense(
                application_rate=float(prediction["application_rate"]),
                fertilizer_type=prediction["fertilizer_type"],
                device_id=device_id,
            )
            status = result["status"]
            completed = utcnow() if status == "COMPLETED" else None
            updated = get_db().update_dispenser_op(
                op_id,
                {
                    "status": status,
                    "actual_dispensed_amount": result.get("actual_dispensed_amount"),
                    "completed_at": completed.isoformat() if completed else None,
                },
            ) or row
            return DispenseResponse(
                id=op_id,
                prediction_id=req.prediction_id,
                fertilizer_type=prediction["fertilizer_type"],
                target_application_rate=float(prediction["application_rate"]),
                actual_dispensed_amount=updated.get("actual_dispensed_amount"),
                status=status,
                message=result.get("message", ""),
                demo=bool(result.get("demo")),
                created_at=created,
                completed_at=completed,
                success=status == "COMPLETED",
            )
        except DispenserError as exc:
            get_db().update_dispenser_op(op_id, {"status": exc.code})
            return DispenseResponse(
                id=op_id,
                prediction_id=req.prediction_id,
                fertilizer_type=prediction["fertilizer_type"],
                target_application_rate=float(prediction["application_rate"]),
                status=exc.code,  # type: ignore[arg-type]
                message=exc.message,
                demo=False,
                created_at=created,
                success=False,
            )

    def hardware_status(self) -> HardwareStatusResponse:
        device = get_db().get_device(self.settings.esp32_device_id)
        connected = False
        if device and device.get("last_seen"):
            from datetime import datetime, timezone

            last = device["last_seen"]
            if isinstance(last, str):
                last_dt = datetime.fromisoformat(last.replace("Z", "+00:00"))
            else:
                last_dt = last
            age = (utcnow() - last_dt).total_seconds()
            connected = age <= self.settings.device_offline_seconds
        if self.settings.demo_mode and not connected:
            return HardwareStatusResponse(
                esp32Connected=True, servoReady=True, dispenserStandby=True
            )
        return HardwareStatusResponse(
            esp32Connected=connected,
            servoReady=connected and bool(self.settings.servo_open_angle is not None or self.settings.demo_mode),
            dispenserStandby=connected,
        )
