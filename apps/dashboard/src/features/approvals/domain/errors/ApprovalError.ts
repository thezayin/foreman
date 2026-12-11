import { DomainError } from "@/core/errors/DomainError";

export class ApprovalError extends DomainError {
  constructor(message: string, detail?: string) {
    super("APPROVAL_OPERATION_FAILED", message, detail);
    this.name = "ApprovalError";
  }
}
