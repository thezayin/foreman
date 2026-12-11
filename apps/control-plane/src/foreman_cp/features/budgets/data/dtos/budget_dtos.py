from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class UpdateAgentBudgetRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    daily_budget_usd: Decimal | None = Field(default=None, ge=0)
    monthly_budget_usd: Decimal | None = Field(default=None, ge=0)


class AgentBudgetSummaryResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    agent_id: str
    agent_name: str
    team_name: str
    status: str
    daily_spent_usd: float
    daily_budget_usd: float | None
    daily_utilization_pct: float | None
    monthly_spent_usd: float
    monthly_budget_usd: float | None
    monthly_utilization_pct: float | None
    allowed_requests_count: int
    blocked_requests_count: int


class TenantSpendOverviewResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    tenant_id: str
    total_daily_spent_usd: float
    total_monthly_spent_usd: float
    total_daily_cap_usd: float
    total_monthly_cap_usd: float
    agents: list[AgentBudgetSummaryResponseDto]
