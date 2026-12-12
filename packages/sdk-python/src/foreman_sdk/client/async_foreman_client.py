import asyncio
import time
from types import TracebackType
from typing import Any
from uuid import uuid4

import httpx

from foreman_sdk.data.mappers.response_mapper import (
    map_approval_ticket,
    map_gateway_response,
    parse_json_safe,
)
from foreman_sdk.domain.entities.models import (
    ApprovalTicket,
    ForemanConfig,
    GatewayResponse,
)
from foreman_sdk.domain.errors.exceptions import ForemanError, ForemanUpstreamError

_MUTATING_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})


class AsyncForemanClient:
    def __init__(
        self,
        config: ForemanConfig,
        http_client: httpx.AsyncClient | None = None,
    ) -> None:
        self._config = config
        self._owns_client = http_client is None
        self._client = http_client or httpx.AsyncClient(timeout=config.timeout_seconds)

    async def __aenter__(self) -> "AsyncForemanClient":
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ) -> None:
        await self.aclose()

    async def aclose(self) -> None:
        if self._owns_client:
            await self._client.aclose()

    async def request(
        self,
        method: str,
        path: str,
        *,
        json_body: dict[str, Any] | None = None,
        params: dict[str, str] | None = None,
        headers: dict[str, str] | None = None,
        idempotency_key: str | None = None,
    ) -> GatewayResponse:
        normalized_method = method.strip().upper()
        normalized_path = path if path.startswith("/") else f"/{path}"
        url = f"{self._config.gateway_base_url.rstrip('/')}{normalized_path}"

        resolved_idem_key = idempotency_key
        if (
            resolved_idem_key is None
            and self._config.auto_idempotency_key
            and normalized_method in _MUTATING_METHODS
        ):
            resolved_idem_key = f"idem-{uuid4()}"

        merged_headers: dict[str, str] = {
            "Authorization": f"Bearer {self._config.agent_token}",
        }
        if resolved_idem_key:
            merged_headers["X-Idempotency-Key"] = resolved_idem_key
        if headers:
            merged_headers.update(headers)

        response = await self._client.request(
            method=normalized_method,
            url=url,
            json=json_body,
            params=params,
            headers=merged_headers,
        )
        return map_gateway_response(response, idempotency_key=resolved_idem_key)

    async def get(
        self,
        path: str,
        *,
        params: dict[str, str] | None = None,
        headers: dict[str, str] | None = None,
    ) -> GatewayResponse:
        return await self.request("GET", path, params=params, headers=headers)

    async def post(
        self,
        path: str,
        json_body: dict[str, Any] | None = None,
        *,
        headers: dict[str, str] | None = None,
        idempotency_key: str | None = None,
    ) -> GatewayResponse:
        return await self.request(
            "POST",
            path,
            json_body=json_body,
            headers=headers,
            idempotency_key=idempotency_key,
        )

    async def call_mcp_tool(
        self,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
        *,
        server: str | None = None,
        estimated_cost_usd: float | None = None,
        idempotency_key: str | None = None,
    ) -> GatewayResponse:
        payload: dict[str, Any] = {
            "tool_name": tool_name,
            "arguments": arguments or {},
        }
        if server is not None:
            payload["server"] = server
        if estimated_cost_usd is not None:
            payload["estimated_cost_usd"] = estimated_cost_usd
        return await self.post(
            "/mcp/tools/call",
            json_body=payload,
            idempotency_key=idempotency_key,
        )

    async def get_approval_ticket(self, ticket_id: str) -> ApprovalTicket:
        url = f"{self._config.control_plane_base_url.rstrip('/')}/v1/approvals"
        response = await self._client.get(
            url,
            headers={"X-Tenant-ID": self._config.tenant_id},
        )
        if response.status_code >= 400:
            raise ForemanUpstreamError(
                code="CONTROL_PLANE_ERROR",
                message=f"Failed to query approvals (HTTP {response.status_code})",
                status_code=response.status_code,
            )

        parsed = parse_json_safe(response.text)
        if isinstance(parsed, list):
            for item in parsed:
                if isinstance(item, dict) and str(item.get("id")) == ticket_id:
                    return map_approval_ticket(item)

        raise ForemanError(
            code="TICKET_NOT_FOUND",
            message=f"Approval ticket '{ticket_id}' was not found",
            status_code=404,
        )

    async def wait_for_approval(
        self,
        ticket_id: str,
        *,
        poll_interval_seconds: float = 1.0,
        timeout_seconds: float = 300.0,
    ) -> ApprovalTicket:
        deadline = time.monotonic() + timeout_seconds
        while True:
            ticket = await self.get_approval_ticket(ticket_id)
            if ticket.status != "pending":
                return ticket
            if time.monotonic() >= deadline:
                raise TimeoutError(
                    f"Timed out after {timeout_seconds}s waiting for approval ticket '{ticket_id}'"
                )
            await asyncio.sleep(poll_interval_seconds)
