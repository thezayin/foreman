from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyEnforcementMode,
    PolicyEntity,
    PolicyRuleClause,
)


@dataclass(frozen=True)
class CreatePolicyInput:
    tenant_id: UUID
    name: str
    description: str | None
    enforcement_mode: PolicyEnforcementMode
    english_prompt: str
    clauses: list[PolicyRuleClause]
    test_cases: list[dict[str, Any]]


class CreateAndCompilePolicyUseCase(ABC):
    @abstractmethod
    async def execute(self, command: CreatePolicyInput) -> Result[PolicyEntity]:
        raise NotImplementedError
