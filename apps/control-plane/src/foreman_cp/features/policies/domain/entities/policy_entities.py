from dataclasses import dataclass
from datetime import datetime
from typing import Any, Literal
from uuid import UUID

PolicyDecision = Literal["ALLOW", "HOLD", "BLOCK"]
PolicyEnforcementMode = Literal["enforce", "audit_only"]
PolicyVersionStatus = Literal["draft", "active", "archived"]
RuleOperator = Literal[">", ">=", "<", "<=", "==", "!=", "contains"]


@dataclass(frozen=True)
class PolicyRuleClause:
    effect: Literal["HOLD", "BLOCK"]
    field_path: str
    operator: RuleOperator
    threshold_value: str | float | int
    target_system: str | None = None
    tool_contains: str | None = None
    reason: str = ""


@dataclass(frozen=True)
class PolicyVersionEntity:
    id: UUID
    policy_id: UUID
    tenant_id: UUID
    version_num: int
    english_prompt: str
    compiled_rego: str
    test_cases: list[dict[str, Any]]
    status: PolicyVersionStatus
    created_at: datetime


@dataclass(frozen=True)
class PolicyEntity:
    id: UUID
    tenant_id: UUID
    name: str
    description: str | None
    active_version_id: UUID | None
    enforcement_mode: PolicyEnforcementMode
    latest_version: PolicyVersionEntity | None
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class PolicySimulationResult:
    decision: PolicyDecision
    reasons: list[str]
    evaluated_input: dict[str, Any]
