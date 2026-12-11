import { Result } from "@/core/result/Result";
import { TenantSpendOverviewEntity } from "@/features/budgets/domain/entities/BudgetEntity";
import { BudgetRepository } from "@/features/budgets/domain/repositories/BudgetRepository";
import { GetSpendOverviewUseCase } from "@/features/budgets/domain/usecases/GetSpendOverviewUseCase";

export class GetSpendOverviewUseCaseImpl implements GetSpendOverviewUseCase {
  constructor(private readonly repository: BudgetRepository) {}

  async execute(): Promise<Result<TenantSpendOverviewEntity>> {
    return this.repository.getSpendOverview();
  }
}
