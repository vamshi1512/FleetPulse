# FleetPulse Backend

FastAPI ingestion, registry, analytics, and simulator services for the FleetPulse platform.

## Responsibilities

- Register fleets and assets
- Ingest live telemetry batches
- Evaluate alert rules and offline detection
- Persist time-series telemetry, alerts, events, and maintenance insights
- Serve dashboard, analytics, and export APIs
- Support simulator, MQTT bridge, and Celery worker entrypoints

## Local Run

```bash
python3 -m venv .venv
./.venv/bin/pip install -e './backend[dev]'
cd backend
../.venv/bin/uvicorn app.main:app --reload
```

The package metadata file exists so editable installs and Docker builds work from the backend context.
