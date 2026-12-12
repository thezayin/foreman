#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STARTED_PROD=0
MOCK_PID=""
MOCK_CONTAINER=""

cleanup() {
  if [ -n "${MOCK_PID}" ]; then
    kill "${MOCK_PID}" >/dev/null 2>&1 || true
  fi
  if [ -n "${MOCK_CONTAINER}" ]; then
    docker rm -f "${MOCK_CONTAINER}" >/dev/null 2>&1 || true
  fi
  if [ "${STARTED_PROD}" -eq 1 ]; then
    docker compose -p foreman-prod -f "${ROOT_DIR}/infra/docker/docker-compose.prod.yml" down >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

MOCK_PY='
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length).decode("utf-8", errors="replace")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(json.dumps({
            "upstream": "mock-stripe-9999",
            "path": self.path,
            "received": body,
        }).encode("utf-8"))

    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, format, *args):
        pass

HTTPServer(("0.0.0.0", 9999), Handler).serve_forever()
'

if ! curl -sf http://localhost:8000/healthz >/dev/null 2>&1; then
  echo "Booting containerized Foreman stack (foreman-prod)..."
  docker compose -p foreman-prod -f "${ROOT_DIR}/infra/docker/docker-compose.prod.yml" up -d
  STARTED_PROD=1

  for _ in $(seq 1 30); do
    if curl -sf http://localhost:8080/healthz >/dev/null 2>&1 \
      && curl -sf http://localhost:8000/healthz >/dev/null 2>&1 \
      && curl -sf http://localhost:3000/ >/dev/null 2>&1; then
      break
    fi
    sleep 1
  done
fi

if docker network inspect foreman-prod_foreman_prod_net >/dev/null 2>&1; then
  docker rm -f foreman-e2e-mock >/dev/null 2>&1 || true
  docker run -d --rm \
    --name foreman-e2e-mock \
    --network foreman-prod_foreman_prod_net \
    --network-alias mock-upstream \
    python:3.12-slim-bookworm \
    python -c "${MOCK_PY}" >/dev/null
  MOCK_CONTAINER="foreman-e2e-mock"
  export E2E_UPSTREAM_URL="http://mock-upstream:9999"
else
  PORT_9999_OPEN=$(python3 -c 'import socket; s=socket.socket(); print(1 if s.connect_ex(("127.0.0.1", 9999))==0 else 0); s.close()')
  if [ "${PORT_9999_OPEN}" -eq 0 ]; then
    python3 -c "${MOCK_PY}" &
    MOCK_PID=$!
    sleep 0.5
  fi
fi

for url in "http://localhost:8080/healthz" "http://localhost:8000/healthz" "http://localhost:3000/"; do
  if ! curl -sf "${url}" >/dev/null 2>&1; then
    echo "Service at ${url} is not reachable."
    exit 1
  fi
done

cd "${ROOT_DIR}/apps/dashboard"
pnpm test:e2e
