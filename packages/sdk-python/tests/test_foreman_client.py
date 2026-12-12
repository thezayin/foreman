import asyncio
import json

import httpx
import pytest

from foreman_sdk import (
    AsyncForemanClient,
    ForemanAgentBlockedError,
    ForemanAuthError,
    ForemanBudgetExceededError,
    ForemanClient,
    ForemanConfig,
    ForemanPolicyBlockedError,
    ForemanPolicyHoldError,
)


def test_config_rejects_empty_token() -> None:
    with pytest.raises(ValueError, match="agent_token"):
        ForemanConfig(agent_token="   ")


def test_sync_client_injects_bearer_and_idempotency_key() -> None:
    captured_auth = ""
    captured_idem = ""

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal captured_auth, captured_idem
        captured_auth = request.headers.get("Authorization", "")
        captured_idem = request.headers.get("X-Idempotency-Key", "")
        return httpx.Response(200, json={"ok": True, "payout_id": "po_123"})

    http_client = httpx.Client(transport=httpx.MockTransport(handler))
    cfg = ForemanConfig(agent_token="fm_agt_test_123")

    with ForemanClient(cfg, http_client=http_client) as client:
        res = client.post("/v1/payouts", json_body={"amount": 250})

    assert res.status_code == 200
    assert res.json_data == {"ok": True, "payout_id": "po_123"}
    assert captured_auth == "Bearer fm_agt_test_123"
    assert captured_idem.startswith("idem-")
    http_client.close()


def test_sync_client_maps_hold_202_with_ticket_id() -> None:
    ticket_uuid = "0910649c-fe8c-419d-9a77-d67d65c7d62c"

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            202,
            json={
                "error": {
                    "code": "POLICY_HOLD_REQUIRED",
                    "message": f"Action held (ticket_id={ticket_uuid}): amount exceeds 5000",
                }
            },
        )

    http_client = httpx.Client(transport=httpx.MockTransport(handler))
    cfg = ForemanConfig(agent_token="fm_agt_test_123")

    with (
        ForemanClient(cfg, http_client=http_client) as client,
        pytest.raises(ForemanPolicyHoldError) as exc_info,
    ):
        client.post("/v1/payouts", json_body={"amount": 6200})

    assert exc_info.value.ticket_id == ticket_uuid
    assert exc_info.value.status_code == 202
    assert exc_info.value.idempotency_key is not None
    http_client.close()


def test_sync_client_maps_401_403_and_429_errors() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        scenario = request.headers.get("X-Scenario", "")
        if scenario == "auth":
            return httpx.Response(401, json={"error": {"code": "UNAUTHORIZED", "message": "bad"}})
        if scenario == "agent_blocked":
            return httpx.Response(
                403,
                json={"error": {"code": "AGENT_BLOCKED", "message": "kill switch active"}},
            )
        if scenario == "policy_blocked":
            return httpx.Response(
                403,
                json={"error": {"code": "POLICY_VIOLATION", "message": "delete forbidden"}},
            )
        return httpx.Response(
            429,
            json={"error": {"code": "BUDGET_EXCEEDED", "message": "daily cap reached"}},
        )

    http_client = httpx.Client(transport=httpx.MockTransport(handler))
    cfg = ForemanConfig(agent_token="fm_agt_test_123")

    with ForemanClient(cfg, http_client=http_client) as client:
        with pytest.raises(ForemanAuthError):
            client.get("/v1/test", headers={"X-Scenario": "auth"})
        with pytest.raises(ForemanAgentBlockedError):
            client.get("/v1/test", headers={"X-Scenario": "agent_blocked"})
        with pytest.raises(ForemanPolicyBlockedError):
            client.get("/v1/test", headers={"X-Scenario": "policy_blocked"})
        with pytest.raises(ForemanBudgetExceededError):
            client.get("/v1/test", headers={"X-Scenario": "budget"})

    http_client.close()


def test_sync_wait_for_approval_polls_until_approved() -> None:
    ticket_uuid = "11111111-2222-3333-4444-555555555555"
    attempts = 0

    def handler(_request: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        status = "pending" if attempts == 1 else "approved"
        return httpx.Response(
            200,
            json=[
                {
                    "id": ticket_uuid,
                    "tenant_id": "00000000-0000-0000-0000-000000000001",
                    "agent_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
                    "target_system": "stripe",
                    "tool_name": "create_payout",
                    "http_method": "POST",
                    "request_path": "/v1/payouts",
                    "status": status,
                    "summary": {"amount": 6200},
                    "decided_by_email": "ops@company.com" if status == "approved" else None,
                    "replay_status_code": 200 if status == "approved" else None,
                    "replay_response_body": json.dumps({"paid": True})
                    if status == "approved"
                    else None,
                }
            ],
        )

    http_client = httpx.Client(transport=httpx.MockTransport(handler))
    cfg = ForemanConfig(agent_token="fm_agt_test_123")

    with ForemanClient(cfg, http_client=http_client) as client:
        ticket = client.wait_for_approval(
            ticket_uuid,
            poll_interval_seconds=0.01,
            timeout_seconds=1.0,
        )

    assert attempts == 2
    assert ticket.status == "approved"
    assert ticket.replay_status_code == 200
    http_client.close()


def test_async_client_and_wait_for_approval() -> None:
    ticket_uuid = "99999999-2222-3333-4444-555555555555"

    async def run_test() -> None:
        def handler(request: httpx.Request) -> httpx.Response:
            if request.url.path == "/v1/approvals":
                return httpx.Response(
                    200,
                    json=[
                        {
                            "id": ticket_uuid,
                            "tenant_id": "00000000-0000-0000-0000-000000000001",
                            "agent_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
                            "target_system": "stripe",
                            "tool_name": "create_payout",
                            "http_method": "POST",
                            "request_path": "/v1/payouts",
                            "status": "approved",
                            "replay_status_code": 200,
                            "replay_response_body": '{"ok":true}',
                        }
                    ],
                )
            return httpx.Response(200, json={"status": "ok"})

        async_http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        cfg = ForemanConfig(agent_token="fm_agt_async_123")
        async with AsyncForemanClient(cfg, http_client=async_http) as client:
            res = await client.post("/v1/payouts", json_body={"amount": 100})
            assert res.status_code == 200
            ticket = await client.wait_for_approval(ticket_uuid, poll_interval_seconds=0.01)
            assert ticket.status == "approved"
        await async_http.aclose()

    asyncio.run(run_test())
