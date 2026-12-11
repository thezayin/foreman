from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyDecision,
    PolicyEnforcementMode,
    PolicyVersionStatus,
    RuleOperator,
)


class PolicyRuleClauseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    effect: Literal["HOLD", "BLOCK"]
    field_path: str = Field(min_length=1, max_length=120)
    operator: RuleOperator
    threshold_value: str | float | int
    target_system: str | None = Field(default=None, max_length=60)
    tool_contains: str | None = Field(default=None, max_length=120)
    reason: str = Field(default="", max_length=240)


class CreatePolicyRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    name: str = Field(min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    enforcement_mode: PolicyEnforcementMode = "enforce"
    english_prompt: str = Field(min_length=3, max_length=2000)
    clauses: list[PolicyRuleClauseDto] = Field(default_factory=list)
    test_cases: list[dict[str, Any]] = Field(default_factory=list)


class SimulatePolicyRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    english_prompt: str | None = Field(default=None, max_length=2000)
    compiled_rego: str | None = Field(default=None, max_length=20000)
    clauses: list[PolicyRuleClauseDto] = Field(default_factory=list)
    sample_input: dict[str, Any]


class PolicyVersionResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    policy_id: str
    tenant_id: str
    version_num: int
    english_prompt: str
    compiled_rego: str
    test_cases: list[dict[str, Any]]
    status: PolicyVersionStatus
    created_at: str


class PolicyResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    tenant_id: str
    name: str
    description: str | None
    active_version_id: str | None
    enforcement_mode: PolicyEnforcementMode
    latest_version: PolicyVersionResponseDto | None
    created_at: str
    updated_at: str


class PolicySimulationResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    decision: PolicyDecision
    reasons: list[str]
    evaluated_input: dict[str, Any]
