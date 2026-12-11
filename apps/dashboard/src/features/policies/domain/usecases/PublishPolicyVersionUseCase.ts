import { Result } from "@/core/result/Result";
import { PolicyEntity } from "@/features/policies/domain/entities/PolicyEntity";

export interface PublishPolicyVersionUseCase {
  execute(policyId: string, versionId: string): Promise<Result<PolicyEntity>>;
}
