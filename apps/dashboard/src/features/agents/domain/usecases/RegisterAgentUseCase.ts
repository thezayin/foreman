import { Result } from "@/core/result/Result";
import {
  MintedAgentEntity,
  RegisterAgentCommand,
} from "@/features/agents/domain/entities/AgentEntity";

export interface RegisterAgentUseCase {
  execute(command: RegisterAgentCommand): Promise<Result<MintedAgentEntity>>;
}
