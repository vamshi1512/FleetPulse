PYTHON ?= ./.venv/bin/python
PIP ?= ./.venv/bin/pip
NPM ?= npm

.PHONY: install backend-install frontend-install dev-backend dev-frontend backend-test frontend-lint frontend-typecheck frontend-test frontend-e2e frontend-build test ci

install: backend-install frontend-install

backend-install:
	$(PIP) install -e './backend[dev]'

frontend-install:
	cd frontend && $(NPM) ci

dev-backend:
	cd backend && ../.venv/bin/uvicorn app.main:app --reload

dev-frontend:
	cd frontend && $(NPM) run dev

backend-test:
	cd backend && ../.venv/bin/pytest

frontend-lint:
	cd frontend && $(NPM) run lint

frontend-typecheck:
	cd frontend && $(NPM) run typecheck

frontend-test:
	cd frontend && $(NPM) run test

frontend-e2e:
	cd frontend && $(NPM) run e2e

frontend-build:
	cd frontend && $(NPM) run build

test: backend-test frontend-typecheck frontend-lint frontend-test

ci: test frontend-build frontend-e2e
