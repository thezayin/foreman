import { TenantSpendOverviewEntity } from "@/features/budgets/domain/entities/BudgetEntity";

export interface SpendGovernanceState {
  readonly isLoading: boolean;
  readonly savingAgentId: string | null;
  readonly overview: TenantSpendOverviewEntity | null;
  readonly errorBanner: string | null;
}

export const initialSpendGovernanceState: SpendGovernanceState = {
  isLoading: true,
  savingAgentId: null,
  overview: null,
  errorBanner: null,
};
