from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.agents.domain.entities.agent_entity import AgentEntity


class ListAgentsUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[list[AgentEntity]]:
        raise NotImplementedError
