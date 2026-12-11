import { DomainError } from "@/core/errors/DomainError";

export class PolicyError extends DomainError {
  constructor(message: string, detail?: string) {
    super("POLICY_OPERATION_FAILED", message, detail);
    this.name = "PolicyError";
  }
}
