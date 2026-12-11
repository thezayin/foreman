import { Result } from "@/core/result/Result";
import { AgentEntity } from "@/features/agents/domain/entities/AgentEntity";

export interface TriggerKillSwitchUseCase {
  execute(agentId: string): Promise<Result<AgentEntity>>;
}
