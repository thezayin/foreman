from typing import Any

from pydantic import BaseModel, ConfigDict

from foreman_cp.features.audit.domain.entities.audit_entities import AuditDecision


class AuditEventResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    tenant_id: str
    sequence_num: int
    agent_id: str | None
    agent_name: str
    policy_id: str | None
    target_system: str
    tool_name: str
    decision: AuditDecision
    reason: str | None
    estimated_cost_usd: float
    payload: dict[str, Any]
    prev_hash: str
    event_hash: str
    created_at: str


class AuditChainVerificationResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    valid: bool
    total_events: int
    genesis_prev_hash: str
    latest_event_hash: str | None
    broken_at_sequence: int | None
    failure_reason: str | None


class AuditComplianceReportResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    tenant_id: str
    generated_at: str
    chain_verification: AuditChainVerificationResponseDto
    decision_counts: dict[str, int]
    total_settled_spend_usd: float
    events: list[AuditEventResponseDto]
