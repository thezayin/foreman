from dataclasses import dataclass
from typing import Any

from foreman_sdk.client.async_foreman_client import AsyncForemanClient
from foreman_sdk.client.foreman_client import ForemanClient
from foreman_sdk.data.mappers.response_mapper import parse_json_safe
from foreman_sdk.domain.entities.models import GatewayResponse
from foreman_sdk.domain.errors.exceptions import (
    ForemanError,
    ForemanPolicyBlockedError,
    ForemanPolicyHoldError,
)


@dataclass(frozen=True)
class McpToolResult:
    tool_name: str
    server: str | None
    status_code: int
    output: dict[str, Any] | list[Any] | str
    idempotency_key: str | None = None


def _to_mcp_result(
    tool_name: str,
    server: str | None,
    response: GatewayResponse,
) -> McpToolResult:
    output: dict[str, Any] | list[Any] | str = (
        response.json_data if response.json_data is not None else response.body_text
    )
    return McpToolResult(
        tool_name=tool_name,
        server=server,
        status_code=response.status_code,
        output=output,
        idempotency_key=response.idempotency_key,
    )


class ForemanMcpClient:
    def __init__(self, client: ForemanClient) -> None:
        self._client = client

    def call_tool(
        self,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
        *,
        server: str | None = None,
        estimated_cost_usd: float | None = None,
        idempotency_key: str | None = None,
    ) -> McpToolResult:
        response = self._client.call_mcp_tool(
            tool_name=tool_name,
            arguments=arguments,
            server=server,
            estimated_cost_usd=estimated_cost_usd,
            idempotency_key=idempotency_key,
        )
        return _to_mcp_result(tool_name, server, response)

    def call_tool_with_approval_wait(
        self,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
        *,
        server: str | None = None,
        estimated_cost_usd: float | None = None,
        poll_interval_seconds: float = 1.0,
        timeout_seconds: float = 300.0,
    ) -> McpToolResult:
        try:
            return self.call_tool(
                tool_name=tool_name,
                arguments=arguments,
                server=server,
                estimated_cost_usd=estimated_cost_usd,
            )
        except ForemanPolicyHoldError as hold_err:
            if not hold_err.ticket_id:
                raise
            ticket = self._client.wait_for_approval(
                hold_err.ticket_id,
                poll_interval_seconds=poll_interval_seconds,
                timeout_seconds=timeout_seconds,
            )
            if ticket.status != "approved":
                reason = (
                    ticket.decision_comment
                    or f"Approval ticket {ticket.id} was {ticket.status}"
                )
                raise ForemanPolicyBlockedError(message=reason, status_code=403) from hold_err

            replay_body = ticket.replay_response_body or ""
            parsed = parse_json_safe(replay_body)
            output: dict[str, Any] | list[Any] | str = parsed if parsed is not None else replay_body
            return McpToolResult(
                tool_name=tool_name,
                server=server,
                status_code=ticket.replay_status_code or 200,
                output=output,
                idempotency_key=hold_err.idempotency_key,
            )


class AsyncForemanMcpClient:
    def __init__(self, client: AsyncForemanClient) -> None:
        self._client = client

    async def call_tool(
        self,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
        *,
        server: str | None = None,
        estimated_cost_usd: float | None = None,
        idempotency_key: str | None = None,
    ) -> McpToolResult:
        response = await self._client.call_mcp_tool(
            tool_name=tool_name,
            arguments=arguments,
            server=server,
            estimated_cost_usd=estimated_cost_usd,
            idempotency_key=idempotency_key,
        )
        return _to_mcp_result(tool_name, server, response)

    async def call_tool_with_approval_wait(
        self,
        tool_name: str,
        arguments: dict[str, Any] | None = None,
        *,
        server: str | None = None,
        estimated_cost_usd: float | None = None,
        poll_interval_seconds: float = 1.0,
        timeout_seconds: float = 300.0,
    ) -> McpToolResult:
        try:
            return await self.call_tool(
                tool_name=tool_name,
                arguments=arguments,
                server=server,
                estimated_cost_usd=estimated_cost_usd,
            )
        except ForemanPolicyHoldError as hold_err:
            if not hold_err.ticket_id:
                raise ForemanError(
                    code="MISSING_TICKET_ID",
                    message=hold_err.message,
                    status_code=202,
                ) from hold_err
            ticket = await self._client.wait_for_approval(
                hold_err.ticket_id,
                poll_interval_seconds=poll_interval_seconds,
                timeout_seconds=timeout_seconds,
            )
            if ticket.status != "approved":
                reason = (
                    ticket.decision_comment
                    or f"Approval ticket {ticket.id} was {ticket.status}"
                )
                raise ForemanPolicyBlockedError(message=reason, status_code=403) from hold_err

            replay_body = ticket.replay_response_body or ""
            parsed = parse_json_safe(replay_body)
            output: dict[str, Any] | list[Any] | str = parsed if parsed is not None else replay_body
            return McpToolResult(
                tool_name=tool_name,
                server=server,
                status_code=ticket.replay_status_code or 200,
                output=output,
                idempotency_key=hold_err.idempotency_key,
            )
