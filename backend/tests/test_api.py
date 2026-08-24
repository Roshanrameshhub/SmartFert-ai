import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.services.land_area import to_hectares, total_fertilizer_from_rate


@pytest.fixture(scope="module")
def client():
    from app.main import app

    with TestClient(app) as c:
        yield c


def _seed_sensors(client):
    client.post(
        "/api/sensors/readings",
        json={
            "device_id": "esp32-001",
            "temperature": 29.5,
            "humidity": 72,
            "soil_moisture": 54,
            "ph": 6.5,
        },
    )


def _base_payload(**overrides):
    payload = {
        "crop_type": "Rice",
        "soil_type": "Loamy",
        "soil_ph": 6.5,
        "growth_stage": "Mid",
        "irrigation_type": "Drip",
        "fertilizer_type": "Urea",
        "land_size": 10,
        "land_unit": "m2",
    }
    payload.update(overrides)
    return payload


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_models_status(client):
    r = client.get("/api/models/status")
    assert r.status_code == 200
    body = r.json()
    assert body["model1"] == "loaded"
    assert body["model2"] == "loaded"


def test_api_health(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["fastapi"] == "ok"


def test_metadata(client):
    r = client.get("/api/metadata")
    assert r.status_code == 200
    body = r.json()
    assert "Rice" in body["crop_types"]
    assert "Loamy" in body["soil_types"]
    assert "Urea" in body["fertilizer_types"]


def test_sensor_ingest_and_latest(client):
    payload = {
        "device_id": "esp32-001",
        "temperature": 29.5,
        "humidity": 72,
        "soil_moisture": 54,
        "ph": 6.5,
    }
    r = client.post("/api/sensors/readings", json=payload)
    assert r.status_code == 200
    body = r.json()
    assert body["soil_moisture_level"] == "Medium"
    assert body["ph"] == 6.5

    latest = client.get("/api/sensors/latest")
    assert latest.status_code == 200
    assert latest.json()["temperature"] == 29.5


def test_ph_unavailable_status(client):
    payload = {
        "device_id": "esp32-001",
        "temperature": 28.0,
        "humidity": 60,
        "soil_moisture": 40,
        "ph": None,
    }
    r = client.post("/api/sensors/readings", json=payload)
    assert r.status_code == 200
    assert r.json()["ph_status"]["status"] == "unavailable"


def test_prediction_pipeline(client):
    _seed_sensors(client)
    r = client.post("/api/predictions", json=_base_payload())
    assert r.status_code == 200, r.text
    body = r.json()
    assert "prediction_id" in body
    assert "predicted_n" in body["model1"]
    assert "application_rate" in body["model2"]
    assert body["sources"]["temperature"] in ("esp32", "demo")
    assert body["land"]["land_area_ha"] == pytest.approx(0.001)
    assert body["land"]["total_fertilizer_kg"] == pytest.approx(
        body["model2"]["application_rate"] * body["land"]["land_area_ha"]
    )
    assert body["total_fertilizer_g"] == pytest.approx(body["land"]["total_fertilizer_kg"] * 1000)


def test_prediction_history(client):
    r = client.get("/api/predictions")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_dispenser_mock(client):
    _seed_sensors(client)
    pred = client.post(
        "/api/predictions",
        json=_base_payload(
            crop_type="Wheat",
            soil_type="Sandy",
            soil_ph=6.8,
            growth_stage="Initial",
            irrigation_type="Flood",
            fertilizer_type="NPK",
            land_size=1,
            land_unit="hectare",
        ),
    )
    assert pred.status_code == 200, pred.text
    pid = pred.json()["prediction_id"]
    r = client.post("/api/dispenser/dispense", json={"prediction_id": pid})
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "COMPLETED"
    assert body["demo"] is True


def test_invalid_category(client):
    _seed_sensors(client)
    r = client.post(
        "/api/predictions",
        json=_base_payload(crop_type="NotACrop"),
    )
    assert r.status_code == 422


@pytest.mark.parametrize(
    "land_size,land_unit,expected_ha",
    [
        (10, "m2", 0.001),
        (1, "acre", 0.404686),
        (1, "hectare", 1.0),
        (100, "cent", 0.40468564224),
    ],
)
def test_land_area_conversions(land_size, land_unit, expected_ha):
    assert to_hectares(land_size, land_unit) == pytest.approx(expected_ha)


def test_total_fertilizer_math():
    rate = 134.8
    area = 0.001
    kg, g = total_fertilizer_from_rate(rate, area)
    assert kg == pytest.approx(0.1348)
    assert g == pytest.approx(134.8)


def test_prediction_land_conversions_via_api(client):
    _seed_sensors(client)
    cases = [
        (10, "m2", 0.001),
        (1, "acre", 0.404686),
        (1, "hectare", 1.0),
        (100, "cent", 0.40468564224),
    ]
    for size, unit, expected_ha in cases:
        r = client.post("/api/predictions", json=_base_payload(land_size=size, land_unit=unit))
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["land_area_ha"] == pytest.approx(expected_ha)
        assert body["land"]["land_area_ha"] == pytest.approx(expected_ha)
        rate = body["application_rate_kg_ha"]
        assert body["total_fertilizer_kg"] == pytest.approx(rate * expected_ha)
        assert body["total_fertilizer_g"] == pytest.approx(body["total_fertilizer_kg"] * 1000)


@pytest.mark.parametrize(
    "bad_payload",
    [
        {"land_size": 0, "land_unit": "m2"},
        {"land_size": -1, "land_unit": "m2"},
        {"land_size": "abc", "land_unit": "m2"},
        {"land_size": 10, "land_unit": "yards"},
    ],
)
def test_invalid_land_size(client, bad_payload):
    _seed_sensors(client)
    r = client.post("/api/predictions", json=_base_payload(**bad_payload))
    assert r.status_code == 422
