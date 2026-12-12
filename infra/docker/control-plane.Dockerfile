FROM openpolicyagent/opa:latest-static AS opa_bin

FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim AS builder

WORKDIR /src/apps/control-plane
ENV UV_COMPILE_BYTECODE=1
ENV UV_LINK_MODE=copy
ENV UV_PYTHON_DOWNLOADS=never

COPY apps/control-plane/pyproject.toml apps/control-plane/uv.lock* ./
RUN uv sync --no-dev --no-install-project

COPY apps/control-plane/src ./src
COPY apps/control-plane/scripts ./scripts
RUN uv sync --no-dev --no-editable

FROM python:3.12-slim-bookworm

RUN groupadd --system foreman \
  && useradd --system --gid foreman --create-home foreman

WORKDIR /app
COPY --from=opa_bin /opa /usr/local/bin/opa
COPY --from=builder /src/apps/control-plane/.venv /app/.venv
COPY --from=builder /src/apps/control-plane/scripts /app/scripts

ENV PATH="/app/.venv/bin:${PATH}"
ENV PYTHONUNBUFFERED=1

USER foreman
EXPOSE 8000

HEALTHCHECK --interval=10s --timeout=3s --start-period=8s --retries=5 \
  CMD ["/app/.venv/bin/python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/v1/health')"]

CMD ["/app/.venv/bin/python", "-m", "uvicorn", "foreman_cp.main:app", "--host", "0.0.0.0", "--port", "8000"]
