import { DomainError } from "@/core/errors/DomainError";

export class AuditError extends DomainError {
  constructor(message: string, detail?: string) {
    super("AUDIT_OPERATION_FAILED", message, detail);
    this.name = "AuditError";
  }
}
