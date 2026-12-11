#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

GW_PORT="${GATEWAY_PORT:-8080}"
CP_PORT="${CONTROL_PLANE_PORT:-8000}"
WEB_PORT="${DASHBOARD_PORT:-3000}"

for port in "$GW_PORT" "$CP_PORT" "$WEB_PORT"; do
  stale_pids="$(lsof -ti :"$port" -sTCP:LISTEN 2>/dev/null || true)"
  if [ -n "$stale_pids" ]; then
    echo "Clearing stale process on port $port (PID: $stale_pids)..."
    echo "$stale_pids" | xargs kill -9 2>/dev/null || true
  fi
done

docker compose -f infra/local/docker-compose.yml --env-file .env up -d

for i in {1..30}; do
  docker compose -f infra/local/docker-compose.yml --env-file .env exec -T postgres pg_isready -U "${POSTGRES_ADMIN_USER:-foreman_admin}" -d "${POSTGRES_DB:-foreman}" >/dev/null 2>&1 && \
  docker compose -f infra/local/docker-compose.yml --env-file .env exec -T redis redis-cli ping >/dev/null 2>&1 && break
  sleep 1
done

(cd apps/gateway && go build -o bin/gateway ./cmd/gateway)

PIDS=()
CLEANED_UP=0

cleanup() {
  if [ "$CLEANED_UP" -eq 1 ]; then
    return
  fi
  CLEANED_UP=1
  echo ""
  echo "Shutting down Foreman services..."
  for pid in "${PIDS[@]:-}"; do
    pkill -TERM -P "$pid" 2>/dev/null || true
    kill -TERM "$pid" 2>/dev/null || true
  done
  sleep 1
  for port in "$GW_PORT" "$CP_PORT" "$WEB_PORT"; do
    rem_pids="$(lsof -ti :"$port" -sTCP:LISTEN 2>/dev/null || true)"
    if [ -n "$rem_pids" ]; then
      echo "$rem_pids" | xargs kill -9 2>/dev/null || true
    fi
  done
  wait 2>/dev/null || true
  echo "All Foreman services stopped."
}

trap cleanup INT TERM EXIT

(cd apps/gateway && exec ./bin/gateway) &
PIDS+=($!)

(cd apps/control-plane && exec uv run uvicorn foreman_cp.main:app --host 127.0.0.1 --port "$CP_PORT") &
PIDS+=($!)

(cd apps/dashboard && exec pnpm dev) &
PIDS+=($!)

echo "Foreman stack running:"
echo "  Dashboard     -> http://localhost:${WEB_PORT}"
echo "  Control Plane -> http://localhost:${CP_PORT}/docs"
echo "  Gateway       -> http://localhost:${GW_PORT}/healthz"
echo "Press Ctrl+C to stop all services."

wait
