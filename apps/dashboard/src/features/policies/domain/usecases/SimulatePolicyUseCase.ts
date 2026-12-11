import { Result } from "@/core/result/Result";
import {
  PolicySimulationEntity,
  SimulatePolicyCommand,
} from "@/features/policies/domain/entities/PolicyEntity";

export interface SimulatePolicyUseCase {
  execute(command: SimulatePolicyCommand): Promise<Result<PolicySimulationEntity>>;
}
