import { Result } from "@/core/result/Result";
import {
  AgentBudgetSummaryEntity,
  UpdateAgentBudgetCommand,
} from "@/features/budgets/domain/entities/BudgetEntity";

export interface UpdateAgentBudgetUseCase {
  execute(command: UpdateAgentBudgetCommand): Promise<Result<AgentBudgetSummaryEntity>>;
}
