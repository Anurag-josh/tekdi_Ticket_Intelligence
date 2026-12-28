# Local setup and troubleshooting

## Before you run
Use a dedicated demo database. Keep the launcher in the same directory as backend/ and frontend/. On a Mac with several Pythons, use Python 3.12 to create the virtual environment. The first run downloads dependencies and builds the UI development cache. No paid AI service is involved.

| Symptom | Check |
|---|---|
| Python build or wheel fails | Confirm Python 3.12 and an up-to-date pip inside a fresh virtual environment. |
| Cannot reach the API | Check port 8000, the backend terminal and GET /api/health. |
| Database unavailable | Check DATABASE_URL, permissions and migration 0002. Run python -m alembic upgrade head from backend/ with the environment active. |
| Port already in use | Stop the other local server. A changed API port also requires updating the Vite proxy. |
| Inbox is empty | Use Load sample tickets or submit a fictional complaint. Preparing the dataset never populates the operational database. |
| No suggested resolution | Check whether the top case is resolved and close enough, its category agrees and the incident allows automatic suggestions. |
| CSV stays in progress after a restart | The job ran inside the stopped process. Start a new upload of the same CSV. Completed rows are skipped by fingerprint. |
| Results differ for the same complaint | The live app includes local tickets and custom categories. The evaluation runs with a fixed history and no custom categories. |

For a fresh test environment use a new project folder or a different development DATABASE_URL. Do not delete a working database to resolve a setup issue.
