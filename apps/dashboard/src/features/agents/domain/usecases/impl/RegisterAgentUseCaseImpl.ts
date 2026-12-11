import { failure, Result } from "@/core/result/Result";
import {
  MintedAgentEntity,
  RegisterAgentCommand,
} from "@/features/agents/domain/entities/AgentEntity";
import { AgentError } from "@/features/agents/domain/errors/AgentError";
import { AgentRepository } from "@/features/agents/domain/repositories/AgentRepository";
import { RegisterAgentUseCase } from "@/features/agents/domain/usecases/RegisterAgentUseCase";

export class RegisterAgentUseCaseImpl implements RegisterAgentUseCase {
  constructor(private readonly repository: AgentRepository) {}

  async execute(command: RegisterAgentCommand): Promise<Result<MintedAgentEntity>> {
    if (!command.name.trim()) {
      return failure(new AgentError("Agent name is required"));
    }
    return this.repository.registerAgent(command);
  }
}
