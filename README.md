# FleetPulse

FleetPulse is a connected mobility and industrial telemetry platform for ingesting, scoring, and visualizing vehicle and device health in real time. It simulates mixed fleets, stores time-series telemetry, evaluates alert rules, estimates maintenance windows, and surfaces the entire operating picture through a premium dark operations dashboard.

## What It Demonstrates

- Realistic fleet and device registry for vehicles and industrial assets
- Telemetry ingestion for speed, battery, fuel, temperature, vibration, signal quality, runtime, odometer, and GPS
- Rule-driven alerts for overheat, low energy, abnormal readings, and offline assets
- Maintenance intelligence with service due estimates, predicted fault labels, and recommendations
- Fleet analytics for uptime, usage, health posture, and alert trends
- Device timelines that combine telemetry posture, alerts, and operational events
- Demo data seeding and streaming simulation via direct API or MQTT
- CI-ready monorepo with tests, Docker, and GitHub Actions

## Product Snapshot

FleetPulse is designed to feel like a real operations product instead of a CRUD demo. The dashboard emphasizes:

- Executive KPIs for uptime, fleet health, active alerts, and usage
- Premium dark visual language for control-room monitoring
- Device spotlight cards and fleet health ranking
- Alert and maintenance queues with severity posture
- Historical trend exploration by time range
- Device drill-down views for route context and event history
- Admin flows for registering devices and running telemetry simulations

## Architecture

```mermaid
flowchart LR
    A["Simulator / Devices"] -->|HTTP telemetry| B["FastAPI ingestion API"]
    A -->|MQTT telemetry| C["MQTT listener"]
    C --> B
    B --> D["Telemetry points"]
    B --> E["Device snapshot"]
    B --> F["Alerts + Events"]
    B --> G["Maintenance insights"]
    D --> H["Analytics service"]
    E --> H
    F --> H
    G --> H
    H --> I["React dashboard"]
    J["Celery worker"] --> B
    K["PostgreSQL / Timescale-ready schema"] --> B
    L["Redis"] --> J
```

## Stack

| Layer | Technology |
| --- | --- |
| Backend | FastAPI, SQLAlchemy async, Pydantic v2, structured logging |
| Data | PostgreSQL / Timescale-ready relational schema, SQLite fallback for local dev and tests |
| Streaming | MQTT bridge and direct HTTP ingestion |
| Jobs | Redis, Celery |
| Frontend | React, TypeScript, Vite, React Query |
| UI | Tailwind CSS, Radix/shadcn-style primitives, Recharts, Framer Motion |
| Testing | Pytest, Vitest, Playwright |
| DevOps | Docker Compose, GitHub Actions |

## Repository Layout

```text
FleetPulse/
├── backend/
│   ├── app/
│   │   ├── api/          # FastAPI routes
│   │   ├── core/         # config, logging, error handling, celery
│   │   ├── db/           # models, session management
│   │   ├── schemas/      # Pydantic contracts
│   │   ├── services/     # registry, telemetry, analytics, demo flows
│   │   └── workers/      # simulator and MQTT entrypoints
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   └── e2e/
├── infrastructure/
│   ├── mosquitto/
│   └── postgres/
├── docker-compose.yml
└── Makefile
```

## Core Flows

### 1. Registry

- Fleets store ownership, region, and industry context
- Devices store type, owner, location, firmware, service intervals, and operating status

### 2. Telemetry Ingestion

- Telemetry records enter through `POST /api/v1/telemetry` or the MQTT bridge
- The ingestion service persists the time-series record, updates the latest device snapshot, recalculates health, and evaluates alert rules

### 3. Alerting and Maintenance

- Active alerts are opened or resolved per device and rule
- Event records capture alert trigger and resolution transitions
- Maintenance insight snapshots derive predicted faults and next service posture from the latest telemetry and usage

### 4. Analytics and Dashboarding

- The dashboard API composes KPIs, breakdowns, trend series, spotlight assets, map points, active alerts, and maintenance queue views
- Device detail endpoints expose telemetry history, route trace, alert list, and event timeline

## Demo Data

The seeded demo environment intentionally includes a realistic spread of asset types and operating conditions:

- Linehaul EV tractors
- Diesel trucks and urban vans
- Reefer vehicles and electric cold-chain vans
- Generators, compressors, forklifts, and cold-storage sensors

The seed data includes healthy, warning, critical, and offline states so the dashboard feels alive on first launch. The simulator can then continue streaming telemetry to evolve the scenario.

## Quick Start

### Option A: Full Docker Demo

```bash
docker compose up --build
```

Available services:

- Frontend: `http://localhost:5173`
- API docs: `http://localhost:8000/docs`
- API health: `http://localhost:8000/api/v1/health`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`
- MQTT broker: `localhost:1883`

Compose services:

- `api`: FastAPI application
- `worker`: Celery worker
- `mqtt-listener`: broker-to-ingestion bridge
- `simulator`: long-running MQTT telemetry publisher
- `db`: Timescale/PostgreSQL
- `redis`: cache and job backend
- `mosquitto`: MQTT broker
- `frontend`: static dashboard served by Nginx

### Option B: Local Development

Prerequisites:

- Python 3.12+
- Node 22+
- npm

Setup:

```bash
python3 -m venv .venv
make backend-install
make frontend-install
```

Run the backend:

```bash
make dev-backend
```

Run the frontend:

```bash
make dev-frontend
```

By default:

- Backend runs on `http://localhost:8000`
- Frontend runs on `http://localhost:5173`
- Backend uses SQLite locally unless `FLEETPULSE_DATABASE_URL` is set
- Frontend can fall back to deterministic demo responses if the API is unavailable

## Environment Configuration

Example env files are included:

- `backend/.env.example`
- `frontend/.env.example`

Most important backend settings:

- `FLEETPULSE_DATABASE_URL`
- `FLEETPULSE_REDIS_URL`
- `FLEETPULSE_MQTT_URL`
- `FLEETPULSE_CORS_ORIGINS`
- `FLEETPULSE_SEED_ON_START`
- `FLEETPULSE_DEMO_MODE`

Most important frontend settings:

- `VITE_API_BASE_URL`
- `VITE_API_FALLBACK`

## Simulator

Two simulation modes are supported:

- `direct`: posts telemetry directly into the ingestion API
- `mqtt`: publishes telemetry to the configured MQTT topic

Example:

```bash
cd backend
../.venv/bin/python -m app.workers.simulator --via direct --interval 0.5 --iterations 50
```

## Important API Endpoints

- `GET /api/v1/health`
- `GET /api/v1/fleets`
- `GET /api/v1/devices`
- `GET /api/v1/devices/{device_id}`
- `POST /api/v1/devices`
- `POST /api/v1/telemetry`
- `GET /api/v1/dashboard/overview`
- `GET /api/v1/dashboard/analytics`
- `GET /api/v1/dashboard/alerts`
- `GET /api/v1/dashboard/events`
- `GET /api/v1/dashboard/reports/export`
- `POST /api/v1/demo/seed`
- `POST /api/v1/demo/simulate`

## Testing

Backend:

```bash
make backend-test
```

Frontend:

```bash
make frontend-typecheck
make frontend-lint
make frontend-test
make frontend-build
make frontend-e2e
```

All core local checks:

```bash
make test
```

CI-equivalent local pass:

```bash
make ci
```

## CI

GitHub Actions runs:

- Backend installation and pytest
- Frontend lint
- Frontend typecheck
- Frontend unit tests
- Frontend production build
- Playwright smoke tests

## Notes

- The data model is relational but time-series friendly, with indexed telemetry, alert, event, and maintenance tables.
- Enum-backed API contracts tighten validation around status, severity, transport, and time-range inputs.
- The frontend demo fallback exists to keep the UI explorable even without a running backend, while Docker disables that fallback for a more realistic end-to-end demo.
