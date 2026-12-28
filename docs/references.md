# Technical references and attribution

The project is based on the supplied Tekdi Technologies AI Engineer Intern assignment. Its confidential source document is excluded from the repository. No commercial customer data, proprietary knowledge base, API key or external AI endpoint is included.

## Dataset and model provenance
The case catalogue, alternate wordings, outcome notes and challenge examples were generated for this project with ChatGPT / Codex. See backend/data/README.md for their creation and limitations. The TF-IDF feature spaces, logistic regression and TruncatedSVD projection are fitted locally. VADER uses an existing English lexicon. The extra language expressions and workflow policies are project code.

## Packages and tools
- [Python](https://www.python.org/), [FastAPI](https://fastapi.tiangolo.com/), [Pydantic](https://docs.pydantic.dev/), [Uvicorn](https://www.uvicorn.org/), [SQLAlchemy](https://www.sqlalchemy.org/) and [Alembic](https://alembic.sqlalchemy.org/) provide the API, schemas, server, persistence and migrations.
- [SQLite](https://sqlite.org/), [PostgreSQL](https://www.postgresql.org/) and [Psycopg](https://www.psycopg.org/) provide the two database options.
- [NumPy](https://numpy.org/), [Pandas](https://pandas.pydata.org/), [scikit-learn](https://scikit-learn.org/), [SciPy](https://scipy.org/), [joblib](https://joblib.readthedocs.io/) and [threadpoolctl](https://github.com/joblib/threadpoolctl) provide data handling, text features, classification, embeddings and export.
- [VADER Sentiment](https://github.com/cjhutto/vaderSentiment) by C. J. Hutto and Eric Gilbert supplies sentiment scoring. The associated study is “VADER: A Parsimonious Rule-based Model for Sentiment Analysis of Social Media Text,” ICWSM 2014.
- [React](https://react.dev/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/) and [Lucide](https://lucide.dev/) support the front end. Charts use HTML and CSS.
- [Pytest](https://pytest.org/), [HTTPX](https://www.python-httpx.org/) and Node's built-in test runner cover automated tests. Playwright and Chromium were used for browser verification. Graphviz produced the architecture drawings. Docker Compose provides an optional environment.
- Dependency manifests and the npm lockfile record exact direct selections and dependency metadata. Package licenses remain with their authors.
