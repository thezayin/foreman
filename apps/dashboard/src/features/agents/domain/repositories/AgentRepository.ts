import { Result } from "@/core/result/Result";
import {
  AgentEntity,
  AgentStatus,
  MintedAgentEntity,
  RegisterAgentCommand,
} from "@/features/agents/domain/entities/AgentEntity";

export interface AgentRepository {
  listAgents(): Promise<Result<readonly AgentEntity[]>>;
  registerAgent(command: RegisterAgentCommand): Promise<Result<MintedAgentEntity>>;
  updateAgentStatus(agentId: string, status: AgentStatus): Promise<Result<AgentEntity>>;
  triggerKillSwitch(agentId: string): Promise<Result<AgentEntity>>;
}
