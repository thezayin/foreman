import { Result } from "@/core/result/Result";
import { TenantSpendOverviewEntity } from "@/features/budgets/domain/entities/BudgetEntity";

export interface GetSpendOverviewUseCase {
  execute(): Promise<Result<TenantSpendOverviewEntity>>;
}
