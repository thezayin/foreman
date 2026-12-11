import { failure, Result } from "@/core/result/Result";
import {
  CreatePolicyCommand,
  PolicyEntity,
} from "@/features/policies/domain/entities/PolicyEntity";
import { PolicyError } from "@/features/policies/domain/errors/PolicyError";
import { PolicyRepository } from "@/features/policies/domain/repositories/PolicyRepository";
import { CreatePolicyUseCase } from "@/features/policies/domain/usecases/CreatePolicyUseCase";

export class CreatePolicyUseCaseImpl implements CreatePolicyUseCase {
  constructor(private readonly repository: PolicyRepository) {}

  async execute(command: CreatePolicyCommand): Promise<Result<PolicyEntity>> {
    if (!command.name.trim()) {
      return failure(new PolicyError("Policy name is required"));
    }
    if (command.englishPrompt.trim().length < 5) {
      return failure(new PolicyError("Policy rule prompt is too short"));
    }
    return this.repository.createPolicy(command);
  }
}
