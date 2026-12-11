from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Any, Literal
from uuid import UUID

AuditDecision = Literal["ALLOW", "HOLD", "BLOCK", "APPROVE", "REJECT"]


@dataclass(frozen=True)
class AuditEventEntity:
    id: UUID
    tenant_id: UUID
    sequence_num: int
    agent_id: UUID | None
    agent_name: str
    policy_id: UUID | None
    target_system: str
    tool_name: str
    decision: AuditDecision
    reason: str | None
    estimated_cost_usd: Decimal
    payload: dict[str, Any]
    prev_hash: str
    event_hash: str
    created_at: datetime


@dataclass(frozen=True)
class AuditChainVerificationEntity:
    valid: bool
    total_events: int
    genesis_prev_hash: str
    latest_event_hash: str | None
    broken_at_sequence: int | None
    failure_reason: str | None


@dataclass(frozen=True)
class AuditComplianceReportEntity:
    tenant_id: UUID
    generated_at: datetime
    chain_verification: AuditChainVerificationEntity
    decision_counts: dict[str, int]
    total_settled_spend_usd: Decimal
    events: list[AuditEventEntity]
