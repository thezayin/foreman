from abc import ABC, abstractmethod
from decimal import Decimal
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.budgets.domain.entities.budget_entities import (
    AgentBudgetSummaryEntity,
    TenantSpendOverviewEntity,
)


class BudgetRepository(ABC):
    @abstractmethod
    async def get_spend_overview(self, tenant_id: UUID) -> Result[TenantSpendOverviewEntity]:
        raise NotImplementedError

    @abstractmethod
    async def update_agent_budget(
        self,
        tenant_id: UUID,
        agent_id: UUID,
        daily_budget_usd: Decimal | None,
        monthly_budget_usd: Decimal | None,
    ) -> Result[AgentBudgetSummaryEntity]:
        raise NotImplementedError
