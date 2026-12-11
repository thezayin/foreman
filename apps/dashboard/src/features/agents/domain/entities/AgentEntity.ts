export type AgentStatus = "active" | "paused" | "kill_switched";

export interface AgentEntity {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly teamName: string;
  readonly description: string | null;
  readonly tokenPrefix: string;
  readonly defaultCredentialId: string | null;
  readonly dailyBudgetUsd: number | null;
  readonly monthlyBudgetUsd: number | null;
  readonly status: AgentStatus;
  readonly lastSeenAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface MintedAgentEntity {
  readonly agent: AgentEntity;
  readonly plaintextToken: string;
}

export interface RegisterAgentCommand {
  readonly name: string;
  readonly teamName: string;
  readonly description: string | null;
  readonly defaultCredentialId: string | null;
  readonly dailyBudgetUsd: number | null;
}
