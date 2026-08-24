from fastapi import APIRouter

from app.core.config import get_settings
from app.db.database import get_db
from app.ml.model_manager import model_manager

router = APIRouter(tags=["health"])


@router.get("/health")
def health_root():
    return {"status": "ok", "service": "smartfert"}


@router.get("/api/health")
def health_api():
    settings = get_settings()
    db_health = get_db().health()
    models = model_manager.status()
    ok = (
        models.get("model1") == "loaded"
        and models.get("model2") == "loaded"
        and db_health.get("status") == "ok"
    )
    return {
        "status": "ok" if ok else "degraded",
        "fastapi": "ok",
        "supabase": db_health,
        "model1": models.get("model1"),
        "model2": models.get("model2"),
        "demo_mode": settings.demo_mode,
    }


@router.get("/api/models/status")
def models_status():
    return model_manager.status()
