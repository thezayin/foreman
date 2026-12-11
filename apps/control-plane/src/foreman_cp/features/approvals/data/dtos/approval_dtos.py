from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import ApprovalStatus


class DecideApprovalRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    reviewer_email: str = Field(default="operator@foreman.local", max_length=160)
    comment: str | None = Field(default=None, max_length=500)


class ApprovalTicketResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    tenant_id: str
    agent_id: str
    policy_id: str | None
    credential_id: str | None
    idempotency_key: str
    target_system: str
    tool_name: str
    http_method: str
    request_path: str
    raw_query: str
    summary: dict[str, Any]
    status: ApprovalStatus
    decided_by_email: str | None
    decision_comment: str | None
    decided_at: str | None
    replay_status_code: int | None
    replay_response_body: str | None
    expires_at: str
    created_at: str
