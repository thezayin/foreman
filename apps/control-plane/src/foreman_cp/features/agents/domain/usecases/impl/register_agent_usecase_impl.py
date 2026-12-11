from decimal import Decimal

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.core.security.token_generator import AgentTokenGenerator
from foreman_cp.features.agents.domain.entities.agent_entity import MintedAgentEntity
from foreman_cp.features.agents.domain.errors.agent_errors import AgentValidationError
from foreman_cp.features.agents.domain.repositories.agent_repository import AgentRepository
from foreman_cp.features.agents.domain.usecases.register_agent_usecase import (
    RegisterAgentInput,
    RegisterAgentUseCase,
)


class RegisterAgentUseCaseImpl(RegisterAgentUseCase):
    def __init__(
        self,
        repository: AgentRepository,
        token_generator: AgentTokenGenerator,
    ) -> None:
        self._repository = repository
        self._token_generator = token_generator

    async def execute(self, command: RegisterAgentInput) -> Result[MintedAgentEntity]:
        clean_name = command.name.strip()
        clean_team = command.team_name.strip() or "default"

        if not clean_name:
            return Failure(AgentValidationError("Agent name must not be empty"))
        if command.daily_budget_usd is not None and command.daily_budget_usd < Decimal("0"):
            return Failure(AgentValidationError("Daily budget cannot be negative"))
        if command.monthly_budget_usd is not None and command.monthly_budget_usd < Decimal("0"):
            return Failure(AgentValidationError("Monthly budget cannot be negative"))

        minted = self._token_generator.mint()

        created_result = await self._repository.create_agent(
            tenant_id=command.tenant_id,
            name=clean_name,
            team_name=clean_team,
            description=command.description.strip() if command.description else None,
            token_hash=minted.token_hash,
            token_prefix=minted.token_prefix,
            default_credential_id=command.default_credential_id,
            daily_budget_usd=command.daily_budget_usd,
            monthly_budget_usd=command.monthly_budget_usd,
        )
        if isinstance(created_result, Failure):
            return created_result

        return Success(
            MintedAgentEntity(
                agent=created_result.value,
                plaintext_token=minted.plaintext_token,
            )
        )
