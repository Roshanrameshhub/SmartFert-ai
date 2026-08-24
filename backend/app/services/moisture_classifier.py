from app.core.config import Settings


def classify_soil_moisture(raw_percent: float, settings: Settings) -> str:
    """Convert calibrated moisture percentage into Low / Medium / High."""
    if raw_percent < 0 or raw_percent > 100:
        # Still classify out-of-range after clamping for robustness, but thresholds remain config-driven.
        value = max(0.0, min(100.0, float(raw_percent)))
    else:
        value = float(raw_percent)

    if value <= settings.soil_moisture_low_max:
        return "Low"
    if value <= settings.soil_moisture_medium_max:
        return "Medium"
    return "High"
