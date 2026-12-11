import { Result } from "@/core/result/Result";
import { PolicyEntity } from "@/features/policies/domain/entities/PolicyEntity";
import { PolicyRepository } from "@/features/policies/domain/repositories/PolicyRepository";
import { PublishPolicyVersionUseCase } from "@/features/policies/domain/usecases/PublishPolicyVersionUseCase";

export class PublishPolicyVersionUseCaseImpl implements PublishPolicyVersionUseCase {
  constructor(private readonly repository: PolicyRepository) {}

  async execute(policyId: string, versionId: string): Promise<Result<PolicyEntity>> {
    return this.repository.publishVersion(policyId, versionId);
  }
}
