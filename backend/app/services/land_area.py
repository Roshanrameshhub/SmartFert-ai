"""Convert farmer land size into hectares for kg/ha application-rate math."""

from __future__ import annotations

from typing import Literal

LandUnit = Literal["m2", "acre", "hectare", "cent"]

# Exact conversion factors to hectares
HA_PER_UNIT: dict[str, float] = {
    "hectare": 1.0,
    "acre": 0.404686,
    "m2": 0.0001,
    "cent": 0.0040468564224,
}

LAND_UNIT_LABELS: dict[str, str] = {
    "m2": "m²",
    "acre": "Acres",
    "hectare": "Hectares",
    "cent": "Cents",
}


def to_hectares(land_size: float, land_unit: str) -> float:
    """Convert land_size in land_unit to hectares."""
    factor = HA_PER_UNIT[land_unit]
    return float(land_size) * factor


def total_fertilizer_from_rate(application_rate_kg_ha: float, land_area_ha: float) -> tuple[float, float]:
    """Return (total_kg, total_g) from Model 2 rate × area."""
    total_kg = float(application_rate_kg_ha) * float(land_area_ha)
    total_g = total_kg * 1000.0
    return total_kg, total_g
