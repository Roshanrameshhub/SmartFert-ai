from typing import List

from fastapi import APIRouter, Query

from app.schemas.prediction import (
    PredictionHistoryItem,
    PredictionRequest,
    PredictionResponse,
)
from app.services.prediction_service import PredictionService

router = APIRouter(prefix="/api/predictions", tags=["predictions"])


@router.post("", response_model=PredictionResponse)
async def create_prediction(payload: PredictionRequest):
    return await PredictionService().run_prediction(payload)


@router.get("", response_model=List[PredictionHistoryItem])
def list_predictions(limit: int = Query(default=50, ge=1, le=200)):
    return PredictionService().list_predictions(limit=limit)


@router.get("/{prediction_id}", response_model=PredictionHistoryItem)
def get_prediction(prediction_id: str):
    return PredictionService().get_prediction(prediction_id)
