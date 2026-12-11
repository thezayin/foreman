from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.agents.domain.entities.agent_entity import AgentEntity, AgentStatus


@dataclass(frozen=True)
class UpdateAgentStatusInput:
    tenant_id: UUID
    agent_id: UUID
    status: AgentStatus


class UpdateAgentStatusUseCase(ABC):
    @abstractmethod
    async def execute(self, command: UpdateAgentStatusInput) -> Result[AgentEntity]:
        raise NotImplementedError
