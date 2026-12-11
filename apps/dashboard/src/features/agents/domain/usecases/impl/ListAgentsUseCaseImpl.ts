import { Result } from "@/core/result/Result";
import { AgentEntity } from "@/features/agents/domain/entities/AgentEntity";
import { AgentRepository } from "@/features/agents/domain/repositories/AgentRepository";
import { ListAgentsUseCase } from "@/features/agents/domain/usecases/ListAgentsUseCase";

export class ListAgentsUseCaseImpl implements ListAgentsUseCase {
  constructor(private readonly repository: AgentRepository) {}

  async execute(): Promise<Result<readonly AgentEntity[]>> {
    return this.repository.listAgents();
  }
}
