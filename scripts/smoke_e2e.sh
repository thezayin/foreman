#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MOCK_PID=""

cleanup() {
  if [ -n "${MOCK_PID}" ]; then
    kill "${MOCK_PID}" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

if ! curl -sf http://127.0.0.1:9999/ >/dev/null 2>&1; then
  python3 -c '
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

HTTPServer(("127.0.0.1", 9999), Handler).serve_forever()
' &
  MOCK_PID=$!
  sleep 0.5
fi

for url in "http://localhost:8080/healthz" "http://localhost:8000/v1/health" "http://localhost:3000/"; do
  if ! curl -sf "${url}" >/dev/null 2>&1; then
    echo "Service at ${url} is not reachable. Start the stack first with 'make dev' or 'make prod-up'."
    exit 1
  fi
done

cd "${ROOT_DIR}/apps/dashboard"
pnpm test:e2e
