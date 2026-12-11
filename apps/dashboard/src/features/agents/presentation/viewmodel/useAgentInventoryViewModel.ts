"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getAppEnvConfig } from "@/core/config/env";
import { AgentRepositoryImpl } from "@/features/agents/data/repositories/AgentRepositoryImpl";
import {
  AgentStatus,
  RegisterAgentCommand,
} from "@/features/agents/domain/entities/AgentEntity";
import { ListAgentsUseCaseImpl } from "@/features/agents/domain/usecases/impl/ListAgentsUseCaseImpl";
import { RegisterAgentUseCaseImpl } from "@/features/agents/domain/usecases/impl/RegisterAgentUseCaseImpl";
import { TriggerKillSwitchUseCaseImpl } from "@/features/agents/domain/usecases/impl/TriggerKillSwitchUseCaseImpl";
import { UpdateAgentStatusUseCaseImpl } from "@/features/agents/domain/usecases/impl/UpdateAgentStatusUseCaseImpl";
import { AgentInventoryAction } from "@/features/agents/presentation/action/AgentInventoryAction";
import { AgentInventoryIntent } from "@/features/agents/presentation/intent/AgentInventoryIntent";
import {
  AgentInventoryState,
  initialAgentInventoryState,
} from "@/features/agents/presentation/state/AgentInventoryState";
import { VaultRepositoryImpl } from "@/features/vault/data/repositories/VaultRepositoryImpl";
import { StoreVaultCredentialCommand } from "@/features/vault/domain/entities/VaultCredentialEntity";
import { ListVaultCredentialsUseCaseImpl } from "@/features/vault/domain/usecases/impl/ListVaultCredentialsUseCaseImpl";
import { StoreVaultCredentialUseCaseImpl } from "@/features/vault/domain/usecases/impl/StoreVaultCredentialUseCaseImpl";

export function useAgentInventoryViewModel() {
  const [state, setState] = useState<AgentInventoryState>(initialAgentInventoryState);
  const [pendingAction, setPendingAction] = useState<AgentInventoryAction | null>(null);

  const useCases = useMemo(() => {
    const envConfig = getAppEnvConfig();
    const agentRepo = new AgentRepositoryImpl(envConfig);
    const vaultRepo = new VaultRepositoryImpl(envConfig);

    return {
      listAgents: new ListAgentsUseCaseImpl(agentRepo),
      registerAgent: new RegisterAgentUseCaseImpl(agentRepo),
      updateAgentStatus: new UpdateAgentStatusUseCaseImpl(agentRepo),
      triggerKillSwitch: new TriggerKillSwitchUseCaseImpl(agentRepo),
      listCredentials: new ListVaultCredentialsUseCaseImpl(vaultRepo),
      storeCredential: new StoreVaultCredentialUseCaseImpl(vaultRepo),
    };
  }, []);

  const loadInventory = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, errorBanner: null }));

    const [agentsRes, credsRes] = await Promise.all([
      useCases.listAgents.execute(),
      useCases.listCredentials.execute(),
    ]);

    if (!agentsRes.ok || !credsRes.ok) {
      const errorMsg = !agentsRes.ok
        ? agentsRes.error.message
        : !credsRes.ok
          ? credsRes.error.message
          : "Failed to load inventory";
      setState((prev) => ({
        ...prev,
        isLoading: false,
        errorBanner: errorMsg,
      }));
      return;
    }

    setState((prev) => ({
      ...prev,
      isLoading: false,
      agents: agentsRes.value,
      credentials: credsRes.value,
      errorBanner: null,
    }));
  }, [useCases]);

  const handleStoreCredential = useCallback(
    async (command: StoreVaultCredentialCommand) => {
      setState((prev) => ({ ...prev, isSubmitting: true }));
      const res = await useCases.storeCredential.execute(command);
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
        credentials: [res.value, ...prev.credentials],
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Encrypted and vaulted credential "${res.value.name}".`,
      });
    },
    [useCases],
  );

  const handleRegisterAgent = useCallback(
    async (command: RegisterAgentCommand) => {
      setState((prev) => ({ ...prev, isSubmitting: true }));
      const res = await useCases.registerAgent.execute(command);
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
        agents: [res.value.agent, ...prev.agents],
        newlyMintedAgent: res.value,
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Minted token for "${res.value.agent.name}". Copy it now.`,
      });
    },
    [useCases],
  );

  const handleUpdateStatus = useCallback(
    async (agentId: string, status: AgentStatus) => {
      setState((prev) => ({ ...prev, isSubmitting: true }));
      const res = await useCases.updateAgentStatus.execute(agentId, status);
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
        agents: prev.agents.map((a) => (a.id === agentId ? res.value : a)),
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Agent "${res.value.name}" marked ${res.value.status}.`,
      });
    },
    [useCases],
  );

  const handleKillSwitch = useCallback(
    async (agentId: string) => {
      setState((prev) => ({ ...prev, isSubmitting: true }));
      const res = await useCases.triggerKillSwitch.execute(agentId);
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
        agents: prev.agents.map((a) => (a.id === agentId ? res.value : a)),
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "error",
        message: `EMERGENCY KILL SWITCH ACTIVATED for "${res.value.name}".`,
      });
    },
    [useCases],
  );

  const dispatch = useCallback(
    (intent: AgentInventoryIntent) => {
      switch (intent.type) {
        case "LOAD_INVENTORY":
          void loadInventory();
          break;
        case "STORE_VAULT_CREDENTIAL":
          void handleStoreCredential(intent.command);
          break;
        case "REGISTER_AGENT":
          void handleRegisterAgent(intent.command);
          break;
        case "UPDATE_AGENT_STATUS":
          void handleUpdateStatus(intent.agentId, intent.status);
          break;
        case "TRIGGER_KILL_SWITCH":
          void handleKillSwitch(intent.agentId);
          break;
        case "DISMISS_MINTED_TOKEN":
          setState((prev) => ({ ...prev, newlyMintedAgent: null }));
          break;
      }
    },
    [
      loadInventory,
      handleStoreCredential,
      handleRegisterAgent,
      handleUpdateStatus,
      handleKillSwitch,
    ],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    dispatch({ type: "LOAD_INVENTORY" });
  }, [dispatch]);

  return {
    state,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
