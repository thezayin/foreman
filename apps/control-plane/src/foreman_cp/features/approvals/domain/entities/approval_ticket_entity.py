from dataclasses import dataclass
from datetime import datetime
from typing import Any, Literal
from uuid import UUID

ApprovalStatus = Literal["pending", "approved", "rejected", "expired"]


@dataclass(frozen=True)
class ApprovalTicketEntity:
    id: UUID
    tenant_id: UUID
    agent_id: UUID
    policy_id: UUID | None
    credential_id: UUID | None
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
    decided_at: datetime | None
    replay_status_code: int | None
    replay_response_body: str | None
    expires_at: datetime
    created_at: datetime
