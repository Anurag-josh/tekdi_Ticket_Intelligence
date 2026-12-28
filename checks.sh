#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
cd backend
if [[ ! -x .venv/bin/python ]]; then "${PYTHON_BIN:-python3}" -m venv .venv; fi
.venv/bin/python -m pip install -r requirements-dev.txt
.venv/bin/python -m pytest -q
.venv/bin/python -m scripts.train
.venv/bin/python -m scripts.evaluate
cd ../frontend
if [[ ! -x node_modules/.bin/vite ]] || [[ package-lock.json -nt node_modules/.package-lock.json ]]; then npm ci; fi
npm test
npm run build
