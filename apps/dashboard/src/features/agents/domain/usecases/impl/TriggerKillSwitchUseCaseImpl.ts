import { Result } from "@/core/result/Result";
import { AgentEntity } from "@/features/agents/domain/entities/AgentEntity";
import { AgentRepository } from "@/features/agents/domain/repositories/AgentRepository";
import { TriggerKillSwitchUseCase } from "@/features/agents/domain/usecases/TriggerKillSwitchUseCase";

export class TriggerKillSwitchUseCaseImpl implements TriggerKillSwitchUseCase {
  constructor(private readonly repository: AgentRepository) {}

  async execute(agentId: string): Promise<Result<AgentEntity>> {
    return this.repository.triggerKillSwitch(agentId);
  }
}
