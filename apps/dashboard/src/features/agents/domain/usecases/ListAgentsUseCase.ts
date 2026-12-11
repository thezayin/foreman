import { Result } from "@/core/result/Result";
import { AgentEntity } from "@/features/agents/domain/entities/AgentEntity";

export interface ListAgentsUseCase {
  execute(): Promise<Result<readonly AgentEntity[]>>;
}
