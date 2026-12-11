#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

docker compose -f infra/local/docker-compose.yml --env-file .env up -d

for i in {1..30}; do
  docker compose -f infra/local/docker-compose.yml --env-file .env exec -T postgres pg_isready -U "${POSTGRES_ADMIN_USER:-foreman_admin}" -d "${POSTGRES_DB:-foreman}" >/dev/null 2>&1 && \
  docker compose -f infra/local/docker-compose.yml --env-file .env exec -T redis redis-cli ping >/dev/null 2>&1 && break
  sleep 1
done

(cd apps/gateway && go build -o bin/gateway ./cmd/gateway)

PIDS=()

cleanup() {
  echo ""
  echo "Shutting down Foreman services..."
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
  echo "All Foreman services stopped."
}

trap cleanup INT TERM EXIT

(cd apps/gateway && ./bin/gateway) &
PIDS+=($!)

(cd apps/control-plane && uv run uvicorn foreman_cp.main:app --host 127.0.0.1 --port "${CONTROL_PLANE_PORT:-8000}") &
PIDS+=($!)

(cd apps/dashboard && pnpm dev) &
PIDS+=($!)

echo "Foreman stack running:"
echo "  Dashboard     -> http://localhost:${DASHBOARD_PORT:-3000}"
echo "  Control Plane -> http://localhost:${CONTROL_PLANE_PORT:-8000}/docs"
echo "  Gateway       -> http://localhost:${GATEWAY_PORT:-8080}/healthz"
echo "Press Ctrl+C to stop all services."

wait
