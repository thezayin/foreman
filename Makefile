.PHONY: help verify-env up down ps logs migrate psql psql-admin redis-cli check openapi dev prod-build prod-up prod-down test-e2e

help:
	@echo "Foreman Workspace Commands:"
	@echo "  make dev         - Boot Postgres, Redis, Gateway, Control Plane, and Dashboard"
	@echo "  make check       - Run Go, Python, and TypeScript static checks and unit tests"
	@echo "  make openapi     - Export FastAPI OpenAPI schema to packages/contracts"
	@echo "  make verify-env  - Verify local toolchain and Docker daemon"
	@echo "  make up          - Start local Postgres and Redis containers"
	@echo "  make down        - Stop local containers"
	@echo "  make ps          - Show running container status"
	@echo "  make logs        - Tail container logs"
	@echo "  make migrate     - Apply all SQL schema migrations as admin"
	@echo "  make psql        - Open PostgreSQL shell as runtime app role"
	@echo "  make psql-admin  - Open PostgreSQL shell as admin migration role"
	@echo "  make redis-cli   - Open interactive Redis CLI"

verify-env:
	@go version
	@uv run --python 3.12 python --version
	@pnpm --version
	@opa version | head -n 1
	@docker info >/dev/null 2>&1 && echo "Docker daemon: RUNNING"

up:
	@docker compose -f infra/local/docker-compose.yml --env-file .env up -d

down:
	@docker compose -f infra/local/docker-compose.yml --env-file .env down

ps:
	@docker compose -f infra/local/docker-compose.yml --env-file .env ps

logs:
	@docker compose -f infra/local/docker-compose.yml --env-file .env logs -f

migrate:
	@for f in infra/migrations/*.sql; do echo "Applying $$f..."; docker compose -f infra/local/docker-compose.yml --env-file .env exec -T postgres psql -v ON_ERROR_STOP=1 -U foreman_admin -d foreman < "$$f"; done

psql:
	@docker compose -f infra/local/docker-compose.yml --env-file .env exec postgres psql -U foreman_app -d foreman

psql-admin:
	@docker compose -f infra/local/docker-compose.yml --env-file .env exec postgres psql -U foreman_admin -d foreman

redis-cli:
	@docker compose -f infra/local/docker-compose.yml --env-file .env exec redis redis-cli

check:
	@echo "=== Checking Go Gateway ===" && cd apps/gateway && go vet ./... && go test ./...
	@echo "=== Checking Python Control Plane ===" && cd apps/control-plane && uv run ruff check src scripts tests && uv run mypy src scripts tests && uv run pytest -v
	@echo "=== Checking Next.js Dashboard ===" && cd apps/dashboard && pnpm typecheck

	@echo "=== Checking Python SDK ==="
	cd packages/sdk-python && uv run ruff check src tests examples && uv run mypy src tests examples && uv run pytest -q
openapi:
	@cd apps/control-plane && uv run python scripts/export_openapi.py

dev:
	@./scripts/dev.sh

prod-build:
	@docker compose -p foreman-prod -f infra/docker/docker-compose.prod.yml build

prod-up:
	@docker compose -p foreman-prod -f infra/docker/docker-compose.prod.yml up -d --build

prod-down:
	@docker compose -p foreman-prod -f infra/docker/docker-compose.prod.yml down

test-e2e:
	@./scripts/smoke_e2e.sh
