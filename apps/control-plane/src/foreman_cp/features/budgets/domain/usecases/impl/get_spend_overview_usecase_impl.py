from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.budgets.domain.entities.budget_entities import TenantSpendOverviewEntity
from foreman_cp.features.budgets.domain.repositories.budget_repository import BudgetRepository
from foreman_cp.features.budgets.domain.usecases.get_spend_overview_usecase import (
    GetSpendOverviewUseCase,
)


class GetSpendOverviewUseCaseImpl(GetSpendOverviewUseCase):
    def __init__(self, repository: BudgetRepository) -> None:
        self._repository = repository

    async def execute(self, tenant_id: UUID) -> Result[TenantSpendOverviewEntity]:
        return await self._repository.get_spend_overview(tenant_id)
