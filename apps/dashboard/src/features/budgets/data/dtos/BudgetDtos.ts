export interface UpdateAgentBudgetRequestDto {
  readonly daily_budget_usd: number | null;
  readonly monthly_budget_usd: number | null;
}

export interface AgentBudgetSummaryResponseDto {
  readonly agent_id: string;
  readonly agent_name: string;
  readonly team_name: string;
  readonly status: string;
  readonly daily_spent_usd: number;
  readonly daily_budget_usd: number | null;
  readonly daily_utilization_pct: number | null;
  readonly monthly_spent_usd: number;
  readonly monthly_budget_usd: number | null;
  readonly monthly_utilization_pct: number | null;
  readonly allowed_requests_count: number;
  readonly blocked_requests_count: number;
}

export interface TenantSpendOverviewResponseDto {
  readonly tenant_id: string;
  readonly total_daily_spent_usd: number;
  readonly total_monthly_spent_usd: number;
  readonly total_daily_cap_usd: number;
  readonly total_monthly_cap_usd: number;
  readonly agents: readonly AgentBudgetSummaryResponseDto[];
}
