from typing import Any, Optional


class SmartFertError(Exception):
    def __init__(self, message: str, code: str = "error", status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


class SensorUnavailableError(SmartFertError):
    def __init__(self, message: str = "ESP32 sensor data unavailable"):
        super().__init__(message, code="sensor_unavailable", status_code=503)


class PhUnavailableError(SmartFertError):
    def __init__(self, message: str = "pH sensor unavailable"):
        super().__init__(message, code="ph_unavailable", status_code=422)


class WeatherUnavailableError(SmartFertError):
    def __init__(self, message: str = "Weather API failure"):
        super().__init__(message, code="weather_unavailable", status_code=503)


class ModelNotLoadedError(SmartFertError):
    def __init__(self, message: str = "ML models are not loaded"):
        super().__init__(message, code="model_not_loaded", status_code=503)


class PredictionFailedError(SmartFertError):
    def __init__(self, message: str = "Prediction failed"):
        super().__init__(message, code="prediction_failed", status_code=500)


class InvalidCategoryError(SmartFertError):
    def __init__(self, message: str):
        super().__init__(message, code="invalid_category", status_code=422)


class DispenserError(SmartFertError):
    def __init__(self, message: str, code: str = "dispenser_error", status_code: int = 503):
        super().__init__(message, code=code, status_code=status_code)


class NotFoundError(SmartFertError):
    def __init__(self, message: str):
        super().__init__(message, code="not_found", status_code=404)
