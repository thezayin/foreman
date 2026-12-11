from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyRuleClause,
    PolicySimulationResult,
)


@dataclass(frozen=True)
class SimulatePolicyInput:
    tenant_id: UUID
    english_prompt: str | None
    compiled_rego: str | None
    clauses: list[PolicyRuleClause]
    sample_input: dict[str, Any]


class SimulatePolicyUseCase(ABC):
    @abstractmethod
    async def execute(self, command: SimulatePolicyInput) -> Result[PolicySimulationResult]:
        raise NotImplementedError
