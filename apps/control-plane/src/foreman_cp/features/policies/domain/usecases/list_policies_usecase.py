from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyEntity


class ListPoliciesUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[list[PolicyEntity]]:
        raise NotImplementedError
