import { AgentStatus } from "@/features/agents/domain/entities/AgentEntity";

export interface CreateAgentRequestDto {
  readonly name: string;
  readonly team_name: string;
  readonly description: string | null;
  readonly default_credential_id: string | null;
  readonly daily_budget_usd: number | null;
}

export interface UpdateAgentStatusRequestDto {
  readonly status: AgentStatus;
}

export interface AgentResponseDto {
  readonly id: string;
  readonly tenant_id: string;
  readonly name: string;
  readonly team_name: string;
  readonly description: string | null;
  readonly token_prefix: string;
  readonly default_credential_id: string | null;
  readonly daily_budget_usd: number | null;
  readonly monthly_budget_usd: number | null;
  readonly status: AgentStatus;
  readonly last_seen_at: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface CreatedAgentResponseDto {
  readonly agent: AgentResponseDto;
  readonly plaintext_token: string;
}
