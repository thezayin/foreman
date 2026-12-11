from foreman_cp.core.result.result import Failure, Result
from foreman_cp.features.agents.domain.entities.agent_entity import AgentEntity
from foreman_cp.features.agents.domain.repositories.agent_cache_repository import (
    AgentCacheRepository,
)
from foreman_cp.features.agents.domain.repositories.agent_repository import AgentRepository
from foreman_cp.features.agents.domain.usecases.update_agent_status_usecase import (
    UpdateAgentStatusInput,
    UpdateAgentStatusUseCase,
)


class UpdateAgentStatusUseCaseImpl(UpdateAgentStatusUseCase):
    def __init__(
        self,
        repository: AgentRepository,
        cache_repository: AgentCacheRepository,
    ) -> None:
        self._repository = repository
        self._cache_repository = cache_repository

    async def execute(self, command: UpdateAgentStatusInput) -> Result[AgentEntity]:
        update_result = await self._repository.update_status(
            tenant_id=command.tenant_id,
            agent_id=command.agent_id,
            new_status=command.status,
        )
        if isinstance(update_result, Failure):
            return update_result

        agent = update_result.value
        await self._cache_repository.notify_agent_status_changed(
            tenant_id=agent.tenant_id,
            agent_id=agent.id,
            token_hash=agent.token_hash,
            new_status=agent.status,
        )
        return update_result
