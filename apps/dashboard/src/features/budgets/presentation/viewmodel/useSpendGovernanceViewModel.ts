"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getAppEnvConfig } from "@/core/config/env";
import { BudgetRepositoryImpl } from "@/features/budgets/data/repositories/BudgetRepositoryImpl";
import { UpdateAgentBudgetCommand } from "@/features/budgets/domain/entities/BudgetEntity";
import { GetSpendOverviewUseCaseImpl } from "@/features/budgets/domain/usecases/impl/GetSpendOverviewUseCaseImpl";
import { UpdateAgentBudgetUseCaseImpl } from "@/features/budgets/domain/usecases/impl/UpdateAgentBudgetUseCaseImpl";
import { SpendGovernanceAction } from "@/features/budgets/presentation/action/SpendGovernanceAction";
import { SpendGovernanceIntent } from "@/features/budgets/presentation/intent/SpendGovernanceIntent";
import {
  initialSpendGovernanceState,
  SpendGovernanceState,
} from "@/features/budgets/presentation/state/SpendGovernanceState";

export function useSpendGovernanceViewModel() {
  const [state, setState] = useState<SpendGovernanceState>(initialSpendGovernanceState);
  const [pendingAction, setPendingAction] = useState<SpendGovernanceAction | null>(null);

  const useCases = useMemo(() => {
    const envConfig = getAppEnvConfig();
    const repository = new BudgetRepositoryImpl(envConfig);
    return {
      getOverview: new GetSpendOverviewUseCaseImpl(repository),
      updateBudget: new UpdateAgentBudgetUseCaseImpl(repository),
    };
  }, []);

  const loadOverview = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, errorBanner: null }));
    const res = await useCases.getOverview.execute();
    if (!res.ok) {
      setState((prev) => ({
        ...prev,
        isLoading: false,
        errorBanner: res.error.message,
      }));
      return;
    }

    setState((prev) => ({
      ...prev,
      isLoading: false,
      overview: res.value,
      errorBanner: null,
    }));
  }, [useCases]);

  const handleUpdateBudget = useCallback(
    async (command: UpdateAgentBudgetCommand) => {
      setState((prev) => ({ ...prev, savingAgentId: command.agentId }));
      const res = await useCases.updateBudget.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, savingAgentId: null }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      await loadOverview();
      setState((prev) => ({ ...prev, savingAgentId: null }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Updated budget caps for "${res.value.agentName}" and evicted gateway cache.`,
      });
    },
    [useCases, loadOverview],
  );

  const dispatch = useCallback(
    (intent: SpendGovernanceIntent) => {
      switch (intent.type) {
        case "LOAD_SPEND_OVERVIEW":
          void loadOverview();
          break;
        case "UPDATE_AGENT_BUDGET":
          void handleUpdateBudget(intent.command);
          break;
      }
    },
    [loadOverview, handleUpdateBudget],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    dispatch({ type: "LOAD_SPEND_OVERVIEW" });
  }, [dispatch]);

  return {
    state,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
