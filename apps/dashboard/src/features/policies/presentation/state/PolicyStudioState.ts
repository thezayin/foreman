import {
  PolicyEntity,
  PolicySimulationEntity,
} from "@/features/policies/domain/entities/PolicyEntity";

export interface PolicyStudioState {
  readonly isLoading: boolean;
  readonly isSubmitting: boolean;
  readonly isSimulating: boolean;
  readonly policies: readonly PolicyEntity[];
  readonly selectedPolicyId: string | null;
  readonly simulationResult: PolicySimulationEntity | null;
  readonly errorBanner: string | null;
}

export const initialPolicyStudioState: PolicyStudioState = {
  isLoading: true,
  isSubmitting: false,
  isSimulating: false,
  policies: [],
  selectedPolicyId: null,
  simulationResult: null,
  errorBanner: null,
};
