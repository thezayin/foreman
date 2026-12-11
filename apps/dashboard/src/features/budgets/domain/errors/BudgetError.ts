import { DomainError } from "@/core/errors/DomainError";

export class BudgetError extends DomainError {
  constructor(message: string, detail?: string) {
    super("BUDGET_OPERATION_FAILED", message, detail);
    this.name = "BudgetError";
  }
}
