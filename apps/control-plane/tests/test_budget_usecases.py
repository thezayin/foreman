from decimal import Decimal
from uuid import UUID, uuid4

import pytest

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.budgets.domain.entities.budget_entities import (
    AgentBudgetSummaryEntity,
    TenantSpendOverviewEntity,
)
from foreman_cp.features.budgets.domain.repositories.budget_repository import BudgetRepository
from foreman_cp.features.budgets.domain.usecases.impl.update_agent_budget_usecase_impl import (
    UpdateAgentBudgetUseCaseImpl,
)
from foreman_cp.features.budgets.domain.usecases.update_agent_budget_usecase import (
    UpdateAgentBudgetInput,
)


class StubBudgetRepository(BudgetRepository):
    async def get_spend_overview(self, tenant_id: UUID) -> Result[TenantSpendOverviewEntity]:
        return Success(
            TenantSpendOverviewEntity(
                tenant_id=tenant_id,
                total_daily_spent_usd=Decimal(0),
                total_monthly_spent_usd=Decimal(0),
                total_daily_cap_usd=Decimal(0),
                total_monthly_cap_usd=Decimal(0),
                agents=[],
            )
        )

    async def update_agent_budget(
        self,
        tenant_id: UUID,
        agent_id: UUID,
        daily_budget_usd: Decimal | None,
        monthly_budget_usd: Decimal | None,
    ) -> Result[AgentBudgetSummaryEntity]:
        return Success(
            AgentBudgetSummaryEntity(
                agent_id=agent_id,
                agent_name="test-bot",
                team_name="ops",
                status="active",
                daily_spent_usd=Decimal("1.50"),
                daily_budget_usd=daily_budget_usd,
                daily_utilization_pct=15.0 if daily_budget_usd else None,
                monthly_spent_usd=Decimal("1.50"),
                monthly_budget_usd=monthly_budget_usd,
                monthly_utilization_pct=1.5 if monthly_budget_usd else None,
                allowed_requests_count=3,
                blocked_requests_count=0,
            )
        )


@pytest.mark.anyio
async def test_rejects_negative_daily_budget() -> None:
    use_case = UpdateAgentBudgetUseCaseImpl(StubBudgetRepository())
    res = await use_case.execute(
        UpdateAgentBudgetInput(
            tenant_id=uuid4(),
            agent_id=uuid4(),
            daily_budget_usd=Decimal("-5.00"),
            monthly_budget_usd=None,
        )
    )
    assert isinstance(res, Failure)
    assert res.error.code == "BUDGET_VALIDATION_ERROR"


@pytest.mark.anyio
async def test_updates_valid_budget_caps() -> None:
    use_case = UpdateAgentBudgetUseCaseImpl(StubBudgetRepository())
    res = await use_case.execute(
        UpdateAgentBudgetInput(
            tenant_id=uuid4(),
            agent_id=uuid4(),
            daily_budget_usd=Decimal("10.00"),
            monthly_budget_usd=Decimal("100.00"),
        )
    )
    assert isinstance(res, Success)
    assert res.value.daily_budget_usd == Decimal("10.00")
    assert res.value.daily_utilization_pct == 15.0
