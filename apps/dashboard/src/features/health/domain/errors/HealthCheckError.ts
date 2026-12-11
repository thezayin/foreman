import { DomainError } from "@/core/errors/DomainError";

export class HealthCheckError extends DomainError {
  constructor(message: string, detail?: string) {
    super("HEALTH_CHECK_FAILED", message, detail);
    this.name = "HealthCheckError";
  }
}
