import asyncio
import json

import httpx
import pytest

from foreman_sdk import (
    AsyncForemanClient,
    AsyncForemanMcpClient,
    ForemanClient,
    ForemanConfig,
    ForemanMcpClient,
    ForemanPolicyBlockedError,
    ForemanPolicyHoldError,
    build_foreman_anthropic_http_client,
    build_foreman_async_openai_http_client,
    build_foreman_openai_http_client,
)


def test_mcp_client_call_tool_returns_typed_result() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/mcp/tools/call"
        body = json.loads(request.content.decode("utf-8"))
        assert body["tool_name"] == "query_invoices"
        assert body["server"] == "billing-mcp"
        return httpx.Response(200, json={"invoices": ["inv_1", "inv_2"]})

    http_client = httpx.Client(transport=httpx.MockTransport(handler))
    cfg = ForemanConfig(agent_token="fm_agt_mcp_123")

    with ForemanClient(cfg, http_client=http_client) as client:
        mcp = ForemanMcpClient(client)
        result = mcp.call_tool(
            "query_invoices",
            {"limit": 2},
            server="billing-mcp",
            estimated_cost_usd=0.01,
        )

    assert result.status_code == 200
    assert result.output == {"invoices": ["inv_1", "inv_2"]}
    http_client.close()


def test_mcp_client_waits_for_approval_and_returns_replay_output() -> None:
    ticket_uuid = "12345678-1234-1234-1234-1234567890ab"

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/mcp/tools/call":
            return httpx.Response(
                202,
                json={
                    "error": {
                        "code": "POLICY_HOLD_REQUIRED",
                        "message": f"Held (ticket_id={ticket_uuid})",
                    }
                },
            )
        return httpx.Response(
            200,
            json=[
                {
                    "id": ticket_uuid,
                    "tenant_id": "00000000-0000-0000-0000-000000000001",
                    "agent_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
                    "target_system": "stripe",
                    "tool_name": "wire_transfer",
                    "http_method": "POST",
                    "request_path": "/mcp/tools/call",
                    "status": "approved",
                    "replay_status_code": 200,
                    "replay_response_body": json.dumps({"transfer_id": "tr_999"}),
                }
            ],
        )

    http_client = httpx.Client(transport=httpx.MockTransport(handler))
    cfg = ForemanConfig(agent_token="fm_agt_mcp_123")

    with ForemanClient(cfg, http_client=http_client) as client:
        mcp = ForemanMcpClient(client)
        result = mcp.call_tool_with_approval_wait(
            "wire_transfer",
            {"amount": 9000},
            poll_interval_seconds=0.01,
        )

    assert result.status_code == 200
    assert result.output == {"transfer_id": "tr_999"}
    http_client.close()


def test_mcp_client_raises_blocked_when_approval_rejected() -> None:
    ticket_uuid = "22345678-1234-1234-1234-1234567890ab"

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/mcp/tools/call":
            return httpx.Response(
                202,
                json={
                    "error": {
                        "code": "POLICY_HOLD_REQUIRED",
                        "message": f"Held (ticket_id={ticket_uuid})",
                    }
                },
            )
        return httpx.Response(
            200,
            json=[
                {
                    "id": ticket_uuid,
                    "tenant_id": "00000000-0000-0000-0000-000000000001",
                    "agent_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
                    "target_system": "stripe",
                    "tool_name": "wire_transfer",
                    "http_method": "POST",
                    "request_path": "/mcp/tools/call",
                    "status": "rejected",
                    "decision_comment": "Unverified beneficiary",
                }
            ],
        )

    http_client = httpx.Client(transport=httpx.MockTransport(handler))
    cfg = ForemanConfig(agent_token="fm_agt_mcp_123")

    with (
        ForemanClient(cfg, http_client=http_client) as client,
        pytest.raises(ForemanPolicyBlockedError, match="Unverified beneficiary"),
    ):
        mcp = ForemanMcpClient(client)
        mcp.call_tool_with_approval_wait(
            "wire_transfer",
            {"amount": 9000},
            poll_interval_seconds=0.01,
        )

    http_client.close()


def test_async_mcp_client_waits_for_approval() -> None:
    ticket_uuid = "32345678-1234-1234-1234-1234567890ab"

    async def run_test() -> None:
        def handler(request: httpx.Request) -> httpx.Response:
            if request.url.path == "/mcp/tools/call":
                return httpx.Response(
                    202,
                    json={
                        "error": {
                            "code": "POLICY_HOLD_REQUIRED",
                            "message": f"Held (ticket_id={ticket_uuid})",
                        }
                    },
                )
            return httpx.Response(
                200,
                json=[
                    {
                        "id": ticket_uuid,
                        "tenant_id": "00000000-0000-0000-0000-000000000001",
                        "agent_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
                        "target_system": "stripe",
                        "tool_name": "wire_transfer",
                        "http_method": "POST",
                        "request_path": "/mcp/tools/call",
                        "status": "approved",
                        "replay_status_code": 200,
                        "replay_response_body": '{"ok":true}',
                    }
                ],
            )

        async_http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        cfg = ForemanConfig(agent_token="fm_agt_mcp_async")
        async with AsyncForemanClient(cfg, http_client=async_http) as client:
            mcp = AsyncForemanMcpClient(client)
            res = await mcp.call_tool_with_approval_wait(
                "wire_transfer",
                {"amount": 7500},
                poll_interval_seconds=0.01,
            )
            assert res.output == {"ok": True}
        await async_http.aclose()

    asyncio.run(run_test())


def test_openai_and_anthropic_http_hooks_inject_auth_and_map_hold_error() -> None:
    ticket_uuid = "42345678-1234-1234-1234-1234567890ab"

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("Authorization") == "Bearer fm_agt_llm_123"
        assert request.headers.get("X-Idempotency-Key", "").startswith("idem-")
        if request.url.path == "/v1/messages":
            return httpx.Response(
                202,
                json={
                    "error": {
                        "code": "POLICY_HOLD_REQUIRED",
                        "message": f"Held (ticket_id={ticket_uuid})",
                    }
                },
            )
        return httpx.Response(200, json={"id": "chatcmpl-123"})

    cfg = ForemanConfig(agent_token="fm_agt_llm_123")
    openai_http = build_foreman_openai_http_client(cfg, transport=httpx.MockTransport(handler))
    ok_res = openai_http.post("http://localhost:8080/v1/chat/completions", json={"model": "gpt-4o"})
    assert ok_res.status_code == 200
    openai_http.close()

    anthropic_http = build_foreman_anthropic_http_client(
        cfg,
        transport=httpx.MockTransport(handler),
    )
    with pytest.raises(ForemanPolicyHoldError) as exc_info:
        anthropic_http.post(
            "http://localhost:8080/v1/messages",
            json={"model": "claude-sonnet-4-6"},
        )
    assert exc_info.value.ticket_id == ticket_uuid
    anthropic_http.close()

    async def run_async_hook() -> None:
        async_http = build_foreman_async_openai_http_client(
            cfg,
            transport=httpx.MockTransport(handler),
        )
        res = await async_http.post(
            "http://localhost:8080/v1/chat/completions",
            json={"model": "gpt-4o"},
        )
        assert res.status_code == 200
        await async_http.aclose()

    asyncio.run(run_async_hook())
