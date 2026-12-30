# ClearDesk · Project map

104 repository files. Paths are relative to ticketdesk/. Start with README.md and docs/Relay-Project-Guide.pdf.

## Entry points and configuration

- `.dockerignore`
- `.gitignore`
- `Dockerfile`
- `README.md`
- `STRUCTURE.md`
- `checks.sh`
- `compose.yaml`
- `prepare-data.sh`
- `start.sh`

## Model and data scripts

- `backend/app/ml/__init__.py`
- `backend/app/ml/language.py`
- `backend/app/ml/pipeline.py`
- `backend/app/ml/preprocess.py`
- `backend/scripts/__init__.py`
- `backend/scripts/dataset.py`
- `backend/scripts/eda.py`
- `backend/scripts/evaluate.py`
- `backend/scripts/prepare_data.py`
- `backend/scripts/train.py`

## API and storage

- `backend/.env.example`
- `backend/alembic.ini`
- `backend/app/__init__.py`
- `backend/app/api/__init__.py`
- `backend/app/api/routes/__init__.py`
- `backend/app/api/routes/bulk.py`
- `backend/app/api/routes/health.py`
- `backend/app/api/routes/tickets.py`
- `backend/app/core/__init__.py`
- `backend/app/core/config.py`
- `backend/app/core/errors.py`
- `backend/app/db/__init__.py`
- `backend/app/db/session.py`
- `backend/app/main.py`
- `backend/app/models/__init__.py`
- `backend/app/models/ticket.py`
- `backend/app/models/workspace.py`
- `backend/app/schemas/__init__.py`
- `backend/app/schemas/ticket.py`
- `backend/app/services/__init__.py`
- `backend/app/services/ticket_service.py`
- `backend/migrations/env.py`
- `backend/migrations/script.py.mako`
- `backend/migrations/versions/0001_tickets.py`
- `backend/migrations/versions/0002_analysis.py`
- `backend/requirements-data.txt`
- `backend/requirements-dev.txt`
- `backend/requirements.txt`

## Frontend application

- `frontend/.env.example`
- `frontend/index.html`
- `frontend/package.json`
- `frontend/src/App.jsx`
- `frontend/src/api/client.js`
- `frontend/src/api/tickets.js`
- `frontend/src/components/tickets/TicketForm.jsx`
- `frontend/src/main.jsx`
- `frontend/src/pages/Dashboard.jsx`
- `frontend/src/pages/Review.jsx`
- `frontend/src/pages/TicketDetails.jsx`
- `frontend/src/pages/Tickets.jsx`
- `frontend/src/pages/Tools.jsx`
- `frontend/src/styles/global.css`
- `frontend/src/ui.jsx`
- `frontend/vite.config.js`

## Tests

- `backend/tests/test_api.py`
- `backend/tests/test_data.py`
- `backend/tests/test_workflow.py`
- `frontend/tests/client.test.js`

## Project reports

- `backend/data/README.md`
- `docs/ai-tools.md`
- `docs/api.md`
- `docs/architecture.md`
- `docs/data-review.md`
- `docs/diagrams/architecture.dot`
- `docs/diagrams/database.dot`
- `docs/presentation.md`
- `docs/references.md`
- `docs/setup.md`
- `docs/testing.md`

## Datasets and generated files

- `backend/data/processed/challenge.csv`
- `backend/data/processed/cleaned_tickets.csv`
- `backend/data/processed/history.csv`
- `backend/data/processed/test.csv`
- `backend/data/processed/train.csv`
- `backend/data/processed/train_augmented.csv`
- `backend/data/processed/validation.csv`
- `backend/data/raw/original_tickets.csv`
- `backend/data/reports/category_by_split.csv`
- `backend/data/reports/eda.html`
- `backend/data/reports/summary.json`
- `backend/data/sample/tickets.csv`
- `backend/data/source/challenges.psv`
- `backend/data/source/history.psv`
- `backend/data/source/scenarios.psv`
- `docs/Relay-Project-Guide.pdf`
- `docs/diagrams/architecture.svg`
- `docs/diagrams/database.svg`
- `docs/evaluation/comparison.json`
- `docs/evaluation/initial-test.json`
- `docs/evaluation/retrieval.json`
- `docs/evaluation/test.json`
- `docs/evaluation/validation.json`
- `docs/openapi.json`
- `frontend/package-lock.json`
- `frontend/public/example.csv`

