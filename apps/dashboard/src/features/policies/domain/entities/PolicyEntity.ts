export type PolicyDecision = "ALLOW" | "HOLD" | "BLOCK";
export type PolicyEnforcementMode = "enforce" | "audit_only";
export type PolicyVersionStatus = "draft" | "active" | "archived";

export interface PolicyVersionEntity {
  readonly id: string;
  readonly policyId: string;
  readonly tenantId: string;
  readonly versionNum: number;
  readonly englishPrompt: string;
  readonly compiledRego: string;
  readonly status: PolicyVersionStatus;
  readonly createdAt: string;
}

export interface PolicyEntity {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly description: string | null;
  readonly activeVersionId: string | null;
  readonly enforcementMode: PolicyEnforcementMode;
  readonly latestVersion: PolicyVersionEntity | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PolicySimulationEntity {
  readonly decision: PolicyDecision;
  readonly reasons: readonly string[];
  readonly evaluatedInput: Record<string, unknown>;
}

export interface CreatePolicyCommand {
  readonly name: string;
  readonly description: string | null;
  readonly enforcementMode: PolicyEnforcementMode;
  readonly englishPrompt: string;
}

export interface SimulatePolicyCommand {
  readonly englishPrompt: string | null;
  readonly compiledRego: string | null;
  readonly sampleInput: Record<string, unknown>;
}
