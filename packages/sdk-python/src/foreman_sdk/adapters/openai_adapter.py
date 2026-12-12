from typing import TYPE_CHECKING, Any, cast
from uuid import uuid4

import httpx

from foreman_sdk.data.mappers.response_mapper import map_gateway_response
from foreman_sdk.domain.entities.models import ForemanConfig

if TYPE_CHECKING:
    from openai import AsyncOpenAI, OpenAI

_MUTATING_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})
_GOVERNANCE_ERROR_CODES = frozenset({202, 401, 403, 429})


def build_foreman_openai_http_client(
    config: ForemanConfig,
    transport: httpx.BaseTransport | None = None,
) -> httpx.Client:
    def on_request(request: httpx.Request) -> None:
        request.headers["Authorization"] = f"Bearer {config.agent_token}"
        if (
            config.auto_idempotency_key
            and request.method.upper() in _MUTATING_METHODS
            and "X-Idempotency-Key" not in request.headers
        ):
            request.headers["X-Idempotency-Key"] = f"idem-{uuid4()}"

    def on_response(response: httpx.Response) -> None:
        if response.status_code in _GOVERNANCE_ERROR_CODES:
            response.read()
            idem_key = response.request.headers.get("X-Idempotency-Key")
            map_gateway_response(response, idempotency_key=idem_key)

    return httpx.Client(
        timeout=config.timeout_seconds,
        transport=transport,
        event_hooks={"request": [on_request], "response": [on_response]},
    )


def build_foreman_async_openai_http_client(
    config: ForemanConfig,
    transport: httpx.AsyncBaseTransport | None = None,
) -> httpx.AsyncClient:
    async def on_request(request: httpx.Request) -> None:
        request.headers["Authorization"] = f"Bearer {config.agent_token}"
        if (
            config.auto_idempotency_key
            and request.method.upper() in _MUTATING_METHODS
            and "X-Idempotency-Key" not in request.headers
        ):
            request.headers["X-Idempotency-Key"] = f"idem-{uuid4()}"

    async def on_response(response: httpx.Response) -> None:
        if response.status_code in _GOVERNANCE_ERROR_CODES:
            await response.aread()
            idem_key = response.request.headers.get("X-Idempotency-Key")
            map_gateway_response(response, idempotency_key=idem_key)

    return httpx.AsyncClient(
        timeout=config.timeout_seconds,
        transport=transport,
        event_hooks={"request": [on_request], "response": [on_response]},
    )


def foreman_openai_client(
    config: ForemanConfig,
    *,
    default_headers: dict[str, str] | None = None,
    http_client: httpx.Client | None = None,
) -> "OpenAI":
    try:
        import openai
    except ImportError as exc:
        raise ImportError(
            "openai package is required. Install with: pip install 'foreman-sdk[openai]'"
        ) from exc

    resolved_http = http_client or build_foreman_openai_http_client(config)
    raw_client: Any = openai.OpenAI(
        api_key="foreman-vault-managed",
        base_url=f"{config.gateway_base_url.rstrip('/')}/v1",
        default_headers=default_headers,
        http_client=resolved_http,
    )
    return cast("OpenAI", raw_client)


def foreman_async_openai_client(
    config: ForemanConfig,
    *,
    default_headers: dict[str, str] | None = None,
    http_client: httpx.AsyncClient | None = None,
) -> "AsyncOpenAI":
    try:
        import openai
    except ImportError as exc:
        raise ImportError(
            "openai package is required. Install with: pip install 'foreman-sdk[openai]'"
        ) from exc

    resolved_http = http_client or build_foreman_async_openai_http_client(config)
    raw_client: Any = openai.AsyncOpenAI(
        api_key="foreman-vault-managed",
        base_url=f"{config.gateway_base_url.rstrip('/')}/v1",
        default_headers=default_headers,
        http_client=resolved_http,
    )
    return cast("AsyncOpenAI", raw_client)
