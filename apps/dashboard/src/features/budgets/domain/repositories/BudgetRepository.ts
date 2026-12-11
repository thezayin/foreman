import { Result } from "@/core/result/Result";
import {
  AgentBudgetSummaryEntity,
  TenantSpendOverviewEntity,
  UpdateAgentBudgetCommand,
} from "@/features/budgets/domain/entities/BudgetEntity";

export interface BudgetRepository {
  getSpendOverview(): Promise<Result<TenantSpendOverviewEntity>>;
  updateAgentBudget(
    command: UpdateAgentBudgetCommand,
  ): Promise<Result<AgentBudgetSummaryEntity>>;
}
