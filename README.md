# ClearDesk · Support ticket intelligence

ClearDesk is an individual internship project for support agents. It classifies complaints, estimates sentiment, explains impact, routes work, retrieves historical cases, suggests traceable outcomes and summarises the report. The React app includes a searchable inbox, status updates, feedback, a dashboard, CSV imports and a 17-minute technical walkthrough.

**Use fictional data only.** This local demonstration has no login or access control. All bundled records are synthetic. No external AI account or model download is required. Internet is needed for first-time package installation. Keep this project private.

## Start on macOS or Linux

Extract the project into a fresh folder. Open a terminal inside the directory containing start.sh. Use Python 3.12 and Node.js 22.12+ or 24, with npm, curl and Bash. The shell launcher expects ports 8000 and 5173 to be free. If you use an earlier project, keep its .env, local database and edits separate. The demo will migrate the configured database, so use a dedicated development database.

```bash
python3 --version
node --version
bash start.sh
```

If your default Python has a different version, run `PYTHON_BIN=python3.12 bash start.sh`. Open [ClearDesk](http://127.0.0.1:5173) once Vite is ready. Stop with Ctrl+C. The Python environment and database persist locally. Without DATABASE_URL the database is backend/support.sqlite3. The model is fitted and cached on the first analysis in each API process.

## First five minutes

1. Choose **Load sample tickets** on a fresh overview. Open **Inbox** and select a record. The eight examples are training examples for a UI demonstration, not independent model tests.
2. Select **New ticket**. Use Demo User and demo@example.com. Try the subject “Payment problem” and description “My payment was deducted but my order failed.” Review the source, category, impact, team and model probability.
3. Accept or reject the suggestion. A decision never closes a ticket. To mark it resolved, separately document a verified fictional outcome.
4. In **Import CSV**, upload frontend/public/example.csv. If you already loaded the examples, all eight rows should be duplicates. Download the result.
5. Review filters in **Overview**, add a phrase-based category in **Categories**, and open **Live demo** to rehearse the technical presentation. See docs/presentation.md for the timed script.

## Complete project map

| Phase | Milestone | Implementation |
|---|---|---|
| 1 | 1. Setup and architecture | Separate React and FastAPI services, configuration, Git history and database migrations |
| 1 | 2. Data preparation | 320 reports, grouped partitions, 50 probes, 22 historical cases, export scripts and EDA |
| 1 | 3. AI engine | Trained TF-IDF classifier, local semantic vectors, tone analysis, priority, routing, retrieval, suggestions and extractive summaries |
| 2 | 4. Backend and database | Ticket API, persistent analysis and feedback, CSV jobs and analytics |
| 2 | 5. Frontend | Overview, inbox, intake, detail review, CSV jobs, reference cases and category management |
| 3 | 6. Testing and documentation | Python and JS tests, case-level errors, metrics, API snapshot and technical reports |
| 3 | 7. Demonstration and handover | 17-minute in-app presentation, speaker notes, startup and deployment instructions |

The project is self-contained. It does not require any earlier milestone ZIP. [STRUCTURE.md](STRUCTURE.md) lists every source path.

## Reproduce the results

Run these from the project root. The default data command rewrites only generated demonstration files. It never imports rows into the app.

```bash
bash prepare-data.sh
bash checks.sh
```

The second command installs dependencies, runs all Python tests, exports a local model into backend/artifacts, regenerates metrics, runs JS tests and builds the UI. The artifact is optional. The service fits from the bundled training rows and never loads arbitrary model files. EDA opens offline at backend/data/reports/eda.html. The original holdout snapshot is retained. Changing the data changes the meaning of any comparison. Copy any new sample file to frontend/public/example.csv if you intend to change the UI examples.

## Work on the backend alone

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m alembic upgrade head
python -m pytest -q
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --no-access-log
```

View [Swagger](http://127.0.0.1:8000/api/docs). Swagger's web assets may require a connection. The local schema is in docs/openapi.json. GET /api/health checks the process. GET /api/ready checks all application tables. Legacy records from migration 0001 have an **Analyse older ticket** action.

## Work on the frontend alone

```bash
cd frontend
npm ci
npm test
npm run dev
```

Vite proxies /api to the backend. From the project root, a built dist folder can also be served by FastAPI. After building the UI, run the following from backend/ with the virtual environment active.

```bash
SERVE_UI=1 python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

## PostgreSQL and containers

Create a dedicated PostgreSQL database and a role with migration privileges. Copy backend/.env.example to backend/.env and set DATABASE_URL to a local URL of the form `postgresql+psycopg://USERNAME:PASSWORD@127.0.0.1:5432/support`. URL-encode special characters. Exported shell variables override .env. Run the launcher again to migrate. Switching databases does not copy records.

Optional container path with Docker Compose v2 installed: run `docker compose up --build` from the project root. Visit http://127.0.0.1:8000. The container serves the compiled React UI and API with SQLite in the desk-data volume. Stop with `docker compose down`. Docker was unavailable in the build environment, so this recipe needs its first container smoke test.

## Reports and handover

- [Solution architecture](docs/architecture.md) and [API usage](docs/api.md)
- [AI tools utilization](docs/ai-tools.md) and [testing report](docs/testing.md)
- [Dataset card](backend/data/README.md) and [data review](docs/data-review.md)
- [Live presentation](docs/presentation.md) and [local setup guide](docs/setup.md)
- [Technical references](docs/references.md) and [evaluation evidence](docs/evaluation/)

The archive also has a sibling Git bundle for optional history recovery. The working folder can be used without it. To restore history, from the folder containing relay-history.bundle run `git clone relay-history.bundle relay-with-history`. Work in the clone if you want to continue the commit sequence. No remote service has been configured or contacted on your behalf.
# Tekdi-Ticket-Portal
