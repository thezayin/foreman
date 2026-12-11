import {
  PolicyDecision,
  PolicyEnforcementMode,
  PolicyVersionStatus,
} from "@/features/policies/domain/entities/PolicyEntity";

export interface CreatePolicyRequestDto {
  readonly name: string;
  readonly description: string | null;
  readonly enforcement_mode: PolicyEnforcementMode;
  readonly english_prompt: string;
}

export interface SimulatePolicyRequestDto {
  readonly english_prompt: string | null;
  readonly compiled_rego: string | null;
  readonly sample_input: Record<string, unknown>;
}

export interface PolicyVersionResponseDto {
  readonly id: string;
  readonly policy_id: string;
  readonly tenant_id: string;
  readonly version_num: number;
  readonly english_prompt: string;
  readonly compiled_rego: string;
  readonly status: PolicyVersionStatus;
  readonly created_at: string;
}

export interface PolicyResponseDto {
  readonly id: string;
  readonly tenant_id: string;
  readonly name: string;
  readonly description: string | null;
  readonly active_version_id: string | null;
  readonly enforcement_mode: PolicyEnforcementMode;
  readonly latest_version: PolicyVersionResponseDto | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface PolicySimulationResponseDto {
  readonly decision: PolicyDecision;
  readonly reasons: readonly string[];
  readonly evaluated_input: Record<string, unknown>;
}
