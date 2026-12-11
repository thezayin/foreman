from foreman_cp.features.budgets.data.dtos.budget_dtos import (
    AgentBudgetSummaryResponseDto,
    TenantSpendOverviewResponseDto,
)
from foreman_cp.features.budgets.domain.entities.budget_entities import (
    AgentBudgetSummaryEntity,
    TenantSpendOverviewEntity,
)


class BudgetMapper:
    @staticmethod
    def to_agent_dto(entity: AgentBudgetSummaryEntity) -> AgentBudgetSummaryResponseDto:
        return AgentBudgetSummaryResponseDto(
            agent_id=str(entity.agent_id),
            agent_name=entity.agent_name,
            team_name=entity.team_name,
            status=entity.status,
            daily_spent_usd=float(entity.daily_spent_usd),
            daily_budget_usd=(
                float(entity.daily_budget_usd) if entity.daily_budget_usd is not None else None
            ),
            daily_utilization_pct=entity.daily_utilization_pct,
            monthly_spent_usd=float(entity.monthly_spent_usd),
            monthly_budget_usd=(
                float(entity.monthly_budget_usd)
                if entity.monthly_budget_usd is not None
                else None
            ),
            monthly_utilization_pct=entity.monthly_utilization_pct,
            allowed_requests_count=entity.allowed_requests_count,
            blocked_requests_count=entity.blocked_requests_count,
        )

    @classmethod
    def to_overview_dto(cls, entity: TenantSpendOverviewEntity) -> TenantSpendOverviewResponseDto:
        return TenantSpendOverviewResponseDto(
            tenant_id=str(entity.tenant_id),
            total_daily_spent_usd=float(entity.total_daily_spent_usd),
            total_monthly_spent_usd=float(entity.total_monthly_spent_usd),
            total_daily_cap_usd=float(entity.total_daily_cap_usd),
            total_monthly_cap_usd=float(entity.total_monthly_cap_usd),
            agents=[cls.to_agent_dto(item) for item in entity.agents],
        )
