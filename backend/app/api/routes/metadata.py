from fastapi import APIRouter

from app.schemas.metadata import MetadataResponse
from app.services.metadata_service import MetadataService

router = APIRouter(prefix="/api/metadata", tags=["metadata"])


@router.get("", response_model=MetadataResponse)
def get_metadata():
    return MetadataService().get_metadata()
