FROM node:24-bookworm-slim AS ui
WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci --no-fund --no-audit
COPY frontend/ ./
COPY docs/evaluation/ /build/docs/evaluation/
RUN npm run build

FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 SERVE_UI=1
WORKDIR /app/backend
COPY backend/requirements*.txt ./
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=ui /build/frontend/dist/ /app/frontend/dist/
RUN useradd --create-home desk && mkdir -p /data && chown desk /data
USER desk
ENV DATABASE_URL=sqlite:////data/support.sqlite3
EXPOSE 8000
CMD ["sh", "-c", "python -m alembic upgrade head && exec python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --no-access-log"]
