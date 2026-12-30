#!/usr/bin/env bash
# Run from any directory with bash /path/to/start.sh.
set -euo pipefail
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
cd "$(dirname "$0")"
root="$PWD"
python_bin="${PYTHON_BIN:-python3}"
"$python_bin" -c 'import sys; assert sys.version_info >= (3, 11), "Use Python 3.11 or 3.12"'
node -e 'const [major,minor] = process.versions.node.split(".").map(Number); if(major < 22 || (major === 22 && minor < 12)) throw Error("Use Node.js 22.12+ or 24")'
cd backend
if [[ ! -x .venv/bin/python ]]; then
  "$python_bin" -m venv .venv
fi
if [[ ! -f .venv/installed ]] || [[ requirements.txt -nt .venv/installed ]] || [[ requirements-dev.txt -nt .venv/installed ]] || [[ requirements-data.txt -nt .venv/installed ]]; then
  .venv/bin/python -m pip install -r requirements-dev.txt
  touch .venv/installed
fi
.venv/bin/python -m alembic upgrade head
cd "$root/frontend"
if [[ ! -x node_modules/.bin/vite ]] || [[ package-lock.json -nt node_modules/.package-lock.json ]]; then
  npm ci
fi
api_pid=""
ui_pid=""
cleanup() {
  if [[ -n "$ui_pid" ]]; then kill "$ui_pid" 2>/dev/null || true; fi
  if [[ -n "$api_pid" ]]; then kill "$api_pid" 2>/dev/null || true; fi
}
trap cleanup EXIT
trap 'exit 130' INT TERM
cd "$root/backend"
.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --no-access-log &
api_pid=$!
for attempt in {1..180}; do
  kill -0 "$api_pid" || exit 1
  if curl -fsS http://127.0.0.1:8000/api/ready >/dev/null 2>&1; then break; fi
  sleep 0.5
done
curl -fsS http://127.0.0.1:8000/api/ready >/dev/null
cd "$root/frontend"
node node_modules/vite/bin/vite.js &
ui_pid=$!
echo "Open http://127.0.0.1:5173/ when Vite is ready. Press Ctrl+C to stop."
while kill -0 "$api_pid" 2>/dev/null && kill -0 "$ui_pid" 2>/dev/null; do sleep 1; done
exit 1
