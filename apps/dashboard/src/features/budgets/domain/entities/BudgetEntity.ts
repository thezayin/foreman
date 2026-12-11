export interface AgentBudgetSummaryEntity {
  readonly agentId: string;
  readonly agentName: string;
  readonly teamName: string;
  readonly status: string;
  readonly dailySpentUsd: number;
  readonly dailyBudgetUsd: number | null;
  readonly dailyUtilizationPct: number | null;
  readonly monthlySpentUsd: number;
  readonly monthlyBudgetUsd: number | null;
  readonly monthlyUtilizationPct: number | null;
  readonly allowedRequestsCount: number;
  readonly blockedRequestsCount: number;
}

export interface TenantSpendOverviewEntity {
  readonly tenantId: string;
  readonly totalDailySpentUsd: number;
  readonly totalMonthlySpentUsd: number;
  readonly totalDailyCapUsd: number;
  readonly totalMonthlyCapUsd: number;
  readonly agents: readonly AgentBudgetSummaryEntity[];
}

export interface UpdateAgentBudgetCommand {
  readonly agentId: string;
  readonly dailyBudgetUsd: number | null;
  readonly monthlyBudgetUsd: number | null;
}
