#!/usr/bin/env bash
# Rebuild the fictional dataset and its offline report. The app database is untouched.
set -euo pipefail
cd "$(dirname "$0")/backend"
if [[ ! -x .venv/bin/python ]]; then
  "${PYTHON_BIN:-python3}" -m venv .venv
fi
if [[ ! -f .venv/data-installed ]] || [[ requirements-data.txt -nt .venv/data-installed ]]; then
  .venv/bin/python -m pip install -r requirements-data.txt
  touch .venv/data-installed
fi
.venv/bin/python -m scripts.prepare_data "$@"
