from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.agents.domain.entities.agent_entity import AgentEntity
from foreman_cp.features.agents.domain.repositories.agent_repository import AgentRepository
from foreman_cp.features.agents.domain.usecases.list_agents_usecase import ListAgentsUseCase


class ListAgentsUseCaseImpl(ListAgentsUseCase):
    def __init__(self, repository: AgentRepository) -> None:
        self._repository = repository

    async def execute(self, tenant_id: UUID) -> Result[list[AgentEntity]]:
        return await self._repository.list_agents(tenant_id)
