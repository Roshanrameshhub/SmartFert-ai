# SmartFert Backend

FastAPI backend for the SmartFert AI + IoT fertilizer application system.

## Architecture

```text
Farmer Frontend → FastAPI → Model 1 (NPK) → Model 2 (Application Rate)
                     ↑              ↓
                   ESP32         Supabase history
                   Weather API      ↓
                                  ESP32 servo dispenser
```

## Models (source of truth)

| Artifact | Role |
|----------|------|
| `ml_artifacts/model_npk.pkl` | Model 1 — predicts N/P/K from `label, temperature, humidity, ph, rainfall` |
| `ml_artifacts/model_application_rate.pkl` | Model 2 — predicts `Application_Rate` |

Pipelines are loaded once at startup with `joblib`. Feature names/order match `Untitled11 (1).ipynb`.

> If you already exported `.pkl` files from Colab/Drive, replace the files in `ml_artifacts/` with yours. The ones shipped here were exported with the **exact notebook training recipe** (`random_state=42`) from the same archives used in the notebook.

## Quick start

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health checks:

- `GET /health`
- `GET /api/health`
- `GET /api/models/status`

## Environment

See `.env.example`. Important flags:

- `DEMO_MODE=true` — explicit demo sensors/weather/dispenser (sources labelled `demo`)
- `DEMO_MODE=false` — require real ESP32 readings + live weather API
- Moisture thresholds: `SOIL_MOISTURE_LOW_MAX`, `SOIL_MOISTURE_MEDIUM_MAX`
- Servo calibration placeholders: `SERVO_CLOSED_ANGLE`, `SERVO_OPEN_ANGLE`, `DISPENSER_CALIBRATION`

Never expose `SUPABASE_SERVICE_ROLE_KEY`, `WEATHER_API_KEY`, or `DATABASE_URL` to the frontend.

## Supabase

1. Create a project
2. Run `supabase/schema.sql` in the SQL editor
3. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`

Without Supabase, the backend uses a local JSON store under `data/`.

## Main endpoints

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/sensors/readings` | ESP32 ingest |
| GET | `/api/sensors/latest` | Latest reading + moisture class |
| GET | `/api/sensors/history` | History |
| GET | `/api/weather` | Rainfall + wind |
| POST | `/api/predictions` | Full Model1→Model2 pipeline |
| GET | `/api/predictions` | History |
| GET | `/api/metadata` | Dropdown categories from dataset |
| POST | `/api/dispenser/dispense` | Dispense from stored prediction |
| WS | `/ws/sensors/{device_id}` | Live sensor stream |

## Verify models

```bash
python scripts/verify_models.py
pytest tests/ -q
```

## Frontend

```bash
cd ../smartfert-ai
copy .env.example .env   # VITE_API_URL=http://localhost:8000
npm install
npm run dev
```

## ESP32

See `esp32/smartfert_sensors.ino`. Post calibrated readings to `/api/sensors/readings`. Send `ph: null` while the pH sensor is unavailable — the API returns an explicit unavailable status and never invents pH.
