import { Result } from "@/core/result/Result";
import { AgentEntity, AgentStatus } from "@/features/agents/domain/entities/AgentEntity";
import { AgentRepository } from "@/features/agents/domain/repositories/AgentRepository";
import { UpdateAgentStatusUseCase } from "@/features/agents/domain/usecases/UpdateAgentStatusUseCase";

export class UpdateAgentStatusUseCaseImpl implements UpdateAgentStatusUseCase {
  constructor(private readonly repository: AgentRepository) {}

  async execute(agentId: string, status: AgentStatus): Promise<Result<AgentEntity>> {
    return this.repository.updateAgentStatus(agentId, status);
  }
}
