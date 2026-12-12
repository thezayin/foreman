from dataclasses import dataclass, field
from typing import Any, Literal

ApprovalStatus = Literal["pending", "approved", "rejected", "expired"]


@dataclass(frozen=True)
class ForemanConfig:
    agent_token: str
    gateway_base_url: str = "http://localhost:8080"
    control_plane_base_url: str = "http://localhost:8000"
    tenant_id: str = "00000000-0000-0000-0000-000000000001"
    timeout_seconds: float = 30.0
    auto_idempotency_key: bool = True

    def __post_init__(self) -> None:
        if not self.agent_token or not self.agent_token.strip():
            raise ValueError("ForemanConfig.agent_token must not be empty")
        if self.timeout_seconds <= 0:
            raise ValueError("ForemanConfig.timeout_seconds must be positive")


@dataclass(frozen=True)
class GatewayResponse:
    status_code: int
    headers: dict[str, str]
    body_text: str
    json_data: dict[str, Any] | list[Any] | None = None
    idempotency_key: str | None = None


@dataclass(frozen=True)
class ApprovalTicket:
    id: str
    tenant_id: str
    agent_id: str
    target_system: str
    tool_name: str
    http_method: str
    request_path: str
    status: ApprovalStatus
    summary: dict[str, Any] = field(default_factory=dict)
    decided_by_email: str | None = None
    decision_comment: str | None = None
    replay_status_code: int | None = None
    replay_response_body: str | None = None
