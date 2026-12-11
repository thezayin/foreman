import { failure, Result } from "@/core/result/Result";
import {
  AgentBudgetSummaryEntity,
  UpdateAgentBudgetCommand,
} from "@/features/budgets/domain/entities/BudgetEntity";
import { BudgetError } from "@/features/budgets/domain/errors/BudgetError";
import { BudgetRepository } from "@/features/budgets/domain/repositories/BudgetRepository";
import { UpdateAgentBudgetUseCase } from "@/features/budgets/domain/usecases/UpdateAgentBudgetUseCase";

export class UpdateAgentBudgetUseCaseImpl implements UpdateAgentBudgetUseCase {
  constructor(private readonly repository: BudgetRepository) {}

  async execute(
    command: UpdateAgentBudgetCommand,
  ): Promise<Result<AgentBudgetSummaryEntity>> {
    if (command.dailyBudgetUsd !== null && command.dailyBudgetUsd < 0) {
      return failure(new BudgetError("Daily budget cap cannot be negative"));
    }
    if (command.monthlyBudgetUsd !== null && command.monthlyBudgetUsd < 0) {
      return failure(new BudgetError("Monthly budget cap cannot be negative"));
    }
    return this.repository.updateAgentBudget(command);
  }
}
