from __future__ import annotations

import logging
from pathlib import Path
from typing import Any, Optional

import joblib

from app.core.config import Settings
from app.core.errors import ModelNotLoadedError

logger = logging.getLogger(__name__)


class ModelManager:
    """Loads both sklearn pipelines once at application startup."""

    def __init__(self) -> None:
        self.model_npk: Any = None
        self.model_application_rate: Any = None
        self.model1_status: str = "not_loaded"
        self.model2_status: str = "not_loaded"
        self._loaded = False

    def load(self, settings: Settings) -> None:
        self.model_npk = self._load_one(settings.model_npk_file, "model1")
        self.model1_status = "loaded"
        self.model_application_rate = self._load_one(
            settings.model_application_rate_file, "model2"
        )
        self.model2_status = "loaded"
        self._loaded = True
        logger.info("Both ML models loaded successfully")

    def _load_one(self, path: Path, name: str) -> Any:
        if not path.exists():
            raise ModelNotLoadedError(f"{name} file not found: {path}")
        logger.info("Loading %s from %s", name, path)
        model = joblib.load(path)
        logger.info("%s loaded (%s)", name, type(model).__name__)
        return model

    @property
    def is_ready(self) -> bool:
        return self._loaded and self.model_npk is not None and self.model_application_rate is not None

    def status(self) -> dict[str, str]:
        return {"model1": self.model1_status, "model2": self.model2_status}

    def require_ready(self) -> None:
        if not self.is_ready:
            raise ModelNotLoadedError()


model_manager = ModelManager()
