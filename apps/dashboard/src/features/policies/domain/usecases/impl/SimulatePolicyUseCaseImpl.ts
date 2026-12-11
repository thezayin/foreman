import { Result } from "@/core/result/Result";
import {
  PolicySimulationEntity,
  SimulatePolicyCommand,
} from "@/features/policies/domain/entities/PolicyEntity";
import { PolicyRepository } from "@/features/policies/domain/repositories/PolicyRepository";
import { SimulatePolicyUseCase } from "@/features/policies/domain/usecases/SimulatePolicyUseCase";

export class SimulatePolicyUseCaseImpl implements SimulatePolicyUseCase {
  constructor(private readonly repository: PolicyRepository) {}

  async execute(command: SimulatePolicyCommand): Promise<Result<PolicySimulationEntity>> {
    return this.repository.simulatePolicy(command);
  }
}
