import { DomainError } from "@/core/errors/DomainError";

export class VaultError extends DomainError {
  constructor(message: string, detail?: string) {
    super("VAULT_OPERATION_FAILED", message, detail);
    this.name = "VaultError";
  }
}
