# Foreman

Vendor-neutral governance, policy enforcement, credential brokering, and tamper-evident audit gateway for AI agents.

## Workspace Layout
- `apps/gateway` — Go low-latency reverse proxy (MCP & LLM APIs) + embedded OPA policy engine
- `apps/control-plane` — Python FastAPI management API, policy compiler, Slack/Teams approvals, compliance exports
- `apps/dashboard` — Next.js 5-screen web console
- `packages/contracts` — Shared OpenAPI specs, JSON schemas, and Rego templates
- `infra/local` — Local Docker Compose stack (PostgreSQL 16 + Redis 7)
- `infra/migrations` — Ordered SQL database migrations
