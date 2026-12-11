from abc import ABC, abstractmethod
from typing import Any

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicySimulationResult


class RegoVerifierRepository(ABC):
    @abstractmethod
    async def verify_rego_syntax(self, rego_source: str) -> Result[bool]:
        raise NotImplementedError

    @abstractmethod
    async def simulate_rego(
        self,
        rego_source: str,
        sample_input: dict[str, Any],
    ) -> Result[PolicySimulationResult]:
        raise NotImplementedError
