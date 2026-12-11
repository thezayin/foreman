from decimal import Decimal

from foreman_cp.core.result.result import Failure, Result
from foreman_cp.features.budgets.domain.entities.budget_entities import AgentBudgetSummaryEntity
from foreman_cp.features.budgets.domain.errors.budget_errors import BudgetValidationError
from foreman_cp.features.budgets.domain.repositories.budget_repository import BudgetRepository
from foreman_cp.features.budgets.domain.usecases.update_agent_budget_usecase import (
    UpdateAgentBudgetInput,
    UpdateAgentBudgetUseCase,
)


class UpdateAgentBudgetUseCaseImpl(UpdateAgentBudgetUseCase):
    def __init__(self, repository: BudgetRepository) -> None:
        self._repository = repository

    async def execute(self, command: UpdateAgentBudgetInput) -> Result[AgentBudgetSummaryEntity]:
        if command.daily_budget_usd is not None and command.daily_budget_usd < Decimal(0):
            return Failure(BudgetValidationError("Daily budget cap cannot be negative"))
        if command.monthly_budget_usd is not None and command.monthly_budget_usd < Decimal(0):
            return Failure(BudgetValidationError("Monthly budget cap cannot be negative"))

        return await self._repository.update_agent_budget(
            tenant_id=command.tenant_id,
            agent_id=command.agent_id,
            daily_budget_usd=command.daily_budget_usd,
            monthly_budget_usd=command.monthly_budget_usd,
        )
