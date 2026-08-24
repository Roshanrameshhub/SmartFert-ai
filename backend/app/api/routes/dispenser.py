from fastapi import APIRouter

from app.schemas.dispenser import DispenseRequest, DispenseResponse, HardwareStatusResponse
from app.services.dispenser_service import DispenserService

router = APIRouter(prefix="/api", tags=["dispenser"])


@router.post("/dispenser/dispense", response_model=DispenseResponse)
async def dispense(payload: DispenseRequest):
    return await DispenserService().dispense(payload)


@router.get("/hardware/status", response_model=HardwareStatusResponse)
def hardware_status():
    return DispenserService().hardware_status()
