import json
from typing import Any, cast

import httpx

from foreman_sdk.domain.entities.models import (
    ApprovalStatus,
    ApprovalTicket,
    GatewayResponse,
)
from foreman_sdk.domain.errors.exceptions import (
    ForemanAgentBlockedError,
    ForemanAuthError,
    ForemanBudgetExceededError,
    ForemanPolicyBlockedError,
    ForemanPolicyHoldError,
    ForemanUpstreamError,
)


def parse_json_safe(raw_text: str) -> dict[str, Any] | list[Any] | None:
    if not raw_text or not raw_text.strip():
        return None
    try:
        parsed = json.loads(raw_text)
    except json.JSONDecodeError:
        return None
    if isinstance(parsed, (dict, list)):
        return parsed
    return None


def extract_error_payload(
    json_data: dict[str, Any] | list[Any] | None,
    fallback_text: str,
) -> tuple[str, str]:
    if isinstance(json_data, dict):
        err_obj = json_data.get("error")
        if isinstance(err_obj, dict):
            code = str(err_obj.get("code") or "GATEWAY_ERROR")
            message = str(err_obj.get("message") or fallback_text or "Gateway request failed")
            return code, message
        detail = json_data.get("detail")
        if isinstance(detail, str) and detail:
            return "CONTROL_PLANE_ERROR", detail
    return "GATEWAY_ERROR", fallback_text or "Gateway request failed"


def map_gateway_response(
    response: httpx.Response,
    idempotency_key: str | None = None,
) -> GatewayResponse:
    body_text = response.text
    json_data = parse_json_safe(body_text)
    headers = dict(response.headers.items())

    if response.status_code == 202:
        _, message = extract_error_payload(json_data, body_text)
        raise ForemanPolicyHoldError(
            message=message,
            idempotency_key=idempotency_key,
            status_code=202,
        )

    if response.status_code == 401:
        _, message = extract_error_payload(json_data, body_text)
        raise ForemanAuthError(message=message, status_code=401)

    if response.status_code == 403:
        code, message = extract_error_payload(json_data, body_text)
        if code == "AGENT_BLOCKED":
            raise ForemanAgentBlockedError(message=message, status_code=403)
        raise ForemanPolicyBlockedError(message=message, status_code=403)

    if response.status_code == 429:
        _, message = extract_error_payload(json_data, body_text)
        raise ForemanBudgetExceededError(message=message, status_code=429)

    if response.status_code >= 400:
        code, message = extract_error_payload(json_data, body_text)
        raise ForemanUpstreamError(
            code=code,
            message=message,
            status_code=response.status_code,
        )

    return GatewayResponse(
        status_code=response.status_code,
        headers=headers,
        body_text=body_text,
        json_data=json_data,
        idempotency_key=idempotency_key,
    )


def map_approval_ticket(raw: dict[str, Any]) -> ApprovalTicket:
    raw_summary = raw.get("summary")
    summary: dict[str, Any] = raw_summary if isinstance(raw_summary, dict) else {}
    raw_status = str(raw.get("status", "pending"))
    status = cast(ApprovalStatus, raw_status)

    replay_code_raw = raw.get("replay_status_code")
    replay_status_code = int(replay_code_raw) if isinstance(replay_code_raw, int) else None

    return ApprovalTicket(
        id=str(raw["id"]),
        tenant_id=str(raw["tenant_id"]),
        agent_id=str(raw["agent_id"]),
        target_system=str(raw["target_system"]),
        tool_name=str(raw["tool_name"]),
        http_method=str(raw["http_method"]),
        request_path=str(raw["request_path"]),
        status=status,
        summary=summary,
        decided_by_email=(
            str(raw["decided_by_email"]) if raw.get("decided_by_email") is not None else None
        ),
        decision_comment=(
            str(raw["decision_comment"]) if raw.get("decision_comment") is not None else None
        ),
        replay_status_code=replay_status_code,
        replay_response_body=(
            str(raw["replay_response_body"])
            if raw.get("replay_response_body") is not None
            else None
        ),
    )
