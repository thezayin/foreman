"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getAppEnvConfig } from "@/core/config/env";
import { PolicyRepositoryImpl } from "@/features/policies/data/repositories/PolicyRepositoryImpl";
import {
  CreatePolicyCommand,
  SimulatePolicyCommand,
} from "@/features/policies/domain/entities/PolicyEntity";
import { CreatePolicyUseCaseImpl } from "@/features/policies/domain/usecases/impl/CreatePolicyUseCaseImpl";
import { ListPoliciesUseCaseImpl } from "@/features/policies/domain/usecases/impl/ListPoliciesUseCaseImpl";
import { PublishPolicyVersionUseCaseImpl } from "@/features/policies/domain/usecases/impl/PublishPolicyVersionUseCaseImpl";
import { SimulatePolicyUseCaseImpl } from "@/features/policies/domain/usecases/impl/SimulatePolicyUseCaseImpl";
import { PolicyStudioAction } from "@/features/policies/presentation/action/PolicyStudioAction";
import { PolicyStudioIntent } from "@/features/policies/presentation/intent/PolicyStudioIntent";
import {
  initialPolicyStudioState,
  PolicyStudioState,
} from "@/features/policies/presentation/state/PolicyStudioState";

export function usePolicyStudioViewModel() {
  const [state, setState] = useState<PolicyStudioState>(initialPolicyStudioState);
  const [pendingAction, setPendingAction] = useState<PolicyStudioAction | null>(null);

  const useCases = useMemo(() => {
    const envConfig = getAppEnvConfig();
    const repository = new PolicyRepositoryImpl(envConfig);
    return {
      listPolicies: new ListPoliciesUseCaseImpl(repository),
      createPolicy: new CreatePolicyUseCaseImpl(repository),
      publishVersion: new PublishPolicyVersionUseCaseImpl(repository),
      simulatePolicy: new SimulatePolicyUseCaseImpl(repository),
    };
  }, []);

  const loadPolicies = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, errorBanner: null }));
    const res = await useCases.listPolicies.execute();
    if (!res.ok) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        errorBanner: res.error.message,
      }));
      return;
    }

    setState((prev) => {
      const nextSelected =
        prev.selectedPolicyId && res.value.some((p) => p.id === prev.selectedPolicyId)
          ? prev.selectedPolicyId
          : (res.value[0]?.id ?? null);
      return {
        ...prev,
        isLoading: false,
        policies: res.value,
        selectedPolicyId: nextSelected,
        errorBanner: null,
      };
    });
  }, [useCases]);

  const handleCreatePolicy = useCallback(
    async (command: CreatePolicyCommand) => {
      setState((prev) => ({ ...prev, isSubmitting: true }));
      const res = await useCases.createPolicy.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, isSubmitting: false }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        isSubmitting: false,
        policies: [res.value, ...prev.policies],
        selectedPolicyId: res.value.id,
        simulationResult: null,
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Compiled & verified Rego v1 for "${res.value.name}".`,
      });
    },
    [useCases],
  );

  const handlePublishVersion = useCallback(
    async (policyId: string, versionId: string) => {
      setState((prev) => ({ ...prev, isSubmitting: true }));
      const res = await useCases.publishVersion.execute(policyId, versionId);
      if (!res.ok) {
        setState((prev) => ({ ...prev, isSubmitting: false }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        isSubmitting: false,
        policies: prev.policies.map((p) => (p.id === policyId ? res.value : p)),
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Published "${res.value.name}" to Redis & Go Gateway.`,
      });
    },
    [useCases],
  );

  const handleSimulatePolicy = useCallback(
    async (command: SimulatePolicyCommand) => {
      setState((prev) => ({ ...prev, isSimulating: true }));
      const res = await useCases.simulatePolicy.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, isSimulating: false }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        isSimulating: false,
        simulationResult: res.value,
      }));
    },
    [useCases],
  );

  const dispatch = useCallback(
    (intent: PolicyStudioIntent) => {
      switch (intent.type) {
        case "LOAD_POLICIES":
          void loadPolicies();
          break;
        case "SELECT_POLICY":
          setState((prev) => ({
            ...prev,
            selectedPolicyId: intent.policyId,
            simulationResult: null,
          }));
          break;
        case "CREATE_AND_COMPILE_POLICY":
          void handleCreatePolicy(intent.command);
          break;
        case "PUBLISH_POLICY_VERSION":
          void handlePublishVersion(intent.policyId, intent.versionId);
          break;
        case "SIMULATE_POLICY":
          void handleSimulatePolicy(intent.command);
          break;
      }
    },
    [loadPolicies, handleCreatePolicy, handlePublishVersion, handleSimulatePolicy],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    dispatch({ type: "LOAD_POLICIES" });
  }, [dispatch]);

  const selectedPolicy =
    state.policies.find((p) => p.id === state.selectedPolicyId) ?? null;

  return {
    state,
    selectedPolicy,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
