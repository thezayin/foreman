import { Result } from "@/core/result/Result";
import { AgentEntity, AgentStatus } from "@/features/agents/domain/entities/AgentEntity";

export interface UpdateAgentStatusUseCase {
  execute(agentId: string, status: AgentStatus): Promise<Result<AgentEntity>>;
}
