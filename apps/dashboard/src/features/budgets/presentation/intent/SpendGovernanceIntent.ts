import { UpdateAgentBudgetCommand } from "@/features/budgets/domain/entities/BudgetEntity";

export type SpendGovernanceIntent =
  | { readonly type: "LOAD_SPEND_OVERVIEW" }
  | { readonly type: "UPDATE_AGENT_BUDGET"; readonly command: UpdateAgentBudgetCommand };
