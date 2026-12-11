import { Result } from "@/core/result/Result";
import {
  CreatePolicyCommand,
  PolicyEntity,
  PolicySimulationEntity,
  SimulatePolicyCommand,
} from "@/features/policies/domain/entities/PolicyEntity";

export interface PolicyRepository {
  listPolicies(): Promise<Result<readonly PolicyEntity[]>>;
  createPolicy(command: CreatePolicyCommand): Promise<Result<PolicyEntity>>;
  publishVersion(policyId: string, versionId: string): Promise<Result<PolicyEntity>>;
  simulatePolicy(command: SimulatePolicyCommand): Promise<Result<PolicySimulationEntity>>;
}
