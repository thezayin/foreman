import { DomainError } from "@/core/errors/DomainError";

export class AgentError extends DomainError {
  constructor(message: string, detail?: string) {
    super("AGENT_OPERATION_FAILED", message, detail);
    this.name = "AgentError";
  }
}
