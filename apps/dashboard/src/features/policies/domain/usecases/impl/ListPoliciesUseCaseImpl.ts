import { Result } from "@/core/result/Result";
import { PolicyEntity } from "@/features/policies/domain/entities/PolicyEntity";
import { PolicyRepository } from "@/features/policies/domain/repositories/PolicyRepository";
import { ListPoliciesUseCase } from "@/features/policies/domain/usecases/ListPoliciesUseCase";

export class ListPoliciesUseCaseImpl implements ListPoliciesUseCase {
  constructor(private readonly repository: PolicyRepository) {}

  async execute(): Promise<Result<readonly PolicyEntity[]>> {
    return this.repository.listPolicies();
  }
}
