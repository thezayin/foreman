import {
  AgentBudgetSummaryResponseDto,
  TenantSpendOverviewResponseDto,
  UpdateAgentBudgetRequestDto,
} from "@/features/budgets/data/dtos/BudgetDtos";
import {
  AgentBudgetSummaryEntity,
  TenantSpendOverviewEntity,
  UpdateAgentBudgetCommand,
} from "@/features/budgets/domain/entities/BudgetEntity";

export class BudgetMapper {
  static toUpdateDto(command: UpdateAgentBudgetCommand): UpdateAgentBudgetRequestDto {
    return {
      daily_budget_usd: command.dailyBudgetUsd,
      monthly_budget_usd: command.monthlyBudgetUsd,
    };
  }

  static toAgentEntity(dto: AgentBudgetSummaryResponseDto): AgentBudgetSummaryEntity {
    return {
      agentId: dto.agent_id,
      agentName: dto.agent_name,
      teamName: dto.team_name,
      status: dto.status,
      dailySpentUsd: dto.daily_spent_usd,
      dailyBudgetUsd: dto.daily_budget_usd,
      dailyUtilizationPct: dto.daily_utilization_pct,
      monthlySpentUsd: dto.monthly_spent_usd,
      monthlyBudgetUsd: dto.monthly_budget_usd,
      monthlyUtilizationPct: dto.monthly_utilization_pct,
      allowedRequestsCount: dto.allowed_requests_count,
      blockedRequestsCount: dto.blocked_requests_count,
    };
  }

  static toOverviewEntity(
    dto: TenantSpendOverviewResponseDto,
  ): TenantSpendOverviewEntity {
    return {
      tenantId: dto.tenant_id,
      totalDailySpentUsd: dto.total_daily_spent_usd,
      totalMonthlySpentUsd: dto.total_monthly_spent_usd,
      totalDailyCapUsd: dto.total_daily_cap_usd,
      totalMonthlyCapUsd: dto.total_monthly_cap_usd,
      agents: dto.agents.map((item) => BudgetMapper.toAgentEntity(item)),
    };
  }
}
