import { Result } from "@/core/result/Result";
import { PolicyEntity } from "@/features/policies/domain/entities/PolicyEntity";

export interface ListPoliciesUseCase {
  execute(): Promise<Result<readonly PolicyEntity[]>>;
}
