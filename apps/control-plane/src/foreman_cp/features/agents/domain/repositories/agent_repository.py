from abc import ABC, abstractmethod
from decimal import Decimal
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.agents.domain.entities.agent_entity import AgentEntity, AgentStatus


class AgentRepository(ABC):
    @abstractmethod
    async def create_agent(
        self,
        tenant_id: UUID,
        name: str,
        team_name: str,
        description: str | None,
        token_hash: str,
        token_prefix: str,
        default_credential_id: UUID | None,
        daily_budget_usd: Decimal | None,
        monthly_budget_usd: Decimal | None,
    ) -> Result[AgentEntity]:
        raise NotImplementedError

    @abstractmethod
    async def list_agents(self, tenant_id: UUID) -> Result[list[AgentEntity]]:
        raise NotImplementedError

    @abstractmethod
    async def update_status(
        self,
        tenant_id: UUID,
        agent_id: UUID,
        new_status: AgentStatus,
    ) -> Result[AgentEntity]:
        raise NotImplementedError
