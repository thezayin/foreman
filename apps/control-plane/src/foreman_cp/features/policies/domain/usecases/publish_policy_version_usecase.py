from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.policies.domain.entities.policy_entities import PolicyEntity


@dataclass(frozen=True)
class PublishPolicyVersionInput:
    tenant_id: UUID
    policy_id: UUID
    version_id: UUID


class PublishPolicyVersionUseCase(ABC):
    @abstractmethod
    async def execute(self, command: PublishPolicyVersionInput) -> Result[PolicyEntity]:
        raise NotImplementedError
