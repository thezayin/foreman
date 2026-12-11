from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.features.agents.domain.entities.agent_entity import AgentStatus


class AgentCacheRepository(ABC):
    @abstractmethod
    async def notify_agent_status_changed(
        self,
        tenant_id: UUID,
        agent_id: UUID,
        token_hash: str,
        new_status: AgentStatus,
    ) -> None:
        raise NotImplementedError
