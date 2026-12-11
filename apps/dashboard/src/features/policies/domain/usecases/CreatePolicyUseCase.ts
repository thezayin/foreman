import { Result } from "@/core/result/Result";
import {
  CreatePolicyCommand,
  PolicyEntity,
} from "@/features/policies/domain/entities/PolicyEntity";

export interface CreatePolicyUseCase {
  execute(command: CreatePolicyCommand): Promise<Result<PolicyEntity>>;
}
