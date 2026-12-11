import {
  CreatePolicyCommand,
  SimulatePolicyCommand,
} from "@/features/policies/domain/entities/PolicyEntity";

export type PolicyStudioIntent =
  | { readonly type: "LOAD_POLICIES" }
  | { readonly type: "SELECT_POLICY"; readonly policyId: string }
  | { readonly type: "CREATE_AND_COMPILE_POLICY"; readonly command: CreatePolicyCommand }
  | { readonly type: "PUBLISH_POLICY_VERSION"; readonly policyId: string; readonly versionId: string }
  | { readonly type: "SIMULATE_POLICY"; readonly command: SimulatePolicyCommand };
