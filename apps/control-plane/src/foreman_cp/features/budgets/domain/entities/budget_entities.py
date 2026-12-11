from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID


@dataclass(frozen=True)
class AgentBudgetSummaryEntity:
    agent_id: UUID
    agent_name: str
    team_name: str
    status: str
    daily_spent_usd: Decimal
    daily_budget_usd: Decimal | None
    daily_utilization_pct: float | None
    monthly_spent_usd: Decimal
    monthly_budget_usd: Decimal | None
    monthly_utilization_pct: float | None
    allowed_requests_count: int
    blocked_requests_count: int


@dataclass(frozen=True)
class TenantSpendOverviewEntity:
    tenant_id: UUID
    total_daily_spent_usd: Decimal
    total_monthly_spent_usd: Decimal
    total_daily_cap_usd: Decimal
    total_monthly_cap_usd: Decimal
    agents: list[AgentBudgetSummaryEntity]
