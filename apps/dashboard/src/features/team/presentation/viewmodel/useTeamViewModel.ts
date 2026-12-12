"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ForemanRole,
  getForemanSession,
  saveForemanSession,
} from "@/core/auth/sessionStore";
import { getAppEnvConfig } from "@/core/config/env";
import { TeamRepositoryImpl } from "@/features/team/data/repositories/TeamRepositoryImpl";
import { CreateTenantUserCommand } from "@/features/team/domain/entities/TeamEntities";
import {
  CreateTenantUserUseCaseImpl,
  DeleteTenantUserUseCaseImpl,
  LoadTeamContextUseCaseImpl,
  MintDevTokenUseCaseImpl,
  UpdateTenantUserRoleUseCaseImpl,
} from "@/features/team/domain/usecases/impl/TeamUseCasesImpl";
import { TeamAction } from "@/features/team/presentation/action/TeamAction";
import { TeamIntent } from "@/features/team/presentation/intent/TeamIntent";
import { initialTeamState, TeamState } from "@/features/team/presentation/state/TeamState";

export function useTeamViewModel() {
  const [state, setState] = useState<TeamState>(initialTeamState);
  const [pendingAction, setPendingAction] = useState<TeamAction | null>(null);

  const useCases = useMemo(() => {
    const env = getAppEnvConfig();
    const repo = new TeamRepositoryImpl(env);
    return {
      loadContext: new LoadTeamContextUseCaseImpl(repo),
      createUser: new CreateTenantUserUseCaseImpl(repo),
      updateRole: new UpdateTenantUserRoleUseCaseImpl(repo),
      deleteUser: new DeleteTenantUserUseCaseImpl(repo),
      mintToken: new MintDevTokenUseCaseImpl(repo),
    };
  }, []);

  const loadContext = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, errorBanner: null }));
    const res = await useCases.loadContext.execute();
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
      principal: res.value.principal,
      kms: res.value.kms,
      users: res.value.users,
      errorBanner: null,
    }));
  }, [useCases]);

  const handleCreateUser = useCallback(
    async (command: CreateTenantUserCommand) => {
      setState((prev) => ({ ...prev, isCreatingUser: true }));
      const res = await useCases.createUser.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, isCreatingUser: false }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }
      await loadContext();
      setState((prev) => ({ ...prev, isCreatingUser: false }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Added ${res.value.email} (${res.value.role}) to tenant.`,
      });
    },
    [useCases, loadContext],
  );

  const handleUpdateUserRole = useCallback(
    async (userId: string, role: ForemanRole) => {
      setState((prev) => ({ ...prev, busyUserId: userId }));
      const res = await useCases.updateRole.execute(userId, role);
      if (!res.ok) {
        setState((prev) => ({ ...prev, busyUserId: null }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }
      await loadContext();
      setState((prev) => ({ ...prev, busyUserId: null }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Updated ${res.value.email} to role '${res.value.role}'.`,
      });
    },
    [useCases, loadContext],
  );

  const handleDeleteUser = useCallback(
    async (userId: string) => {
      setState((prev) => ({ ...prev, busyUserId: userId }));
      const res = await useCases.deleteUser.execute(userId);
      if (!res.ok) {
        setState((prev) => ({ ...prev, busyUserId: null }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }
      await loadContext();
      setState((prev) => ({ ...prev, busyUserId: null }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: "Removed user from tenant RBAC roster.",
      });
    },
    [useCases, loadContext],
  );

  const handleMintAndActivateJwt = useCallback(
    async (email: string, role: ForemanRole) => {
      setState((prev) => ({ ...prev, isMintingToken: true }));
      const current = getForemanSession();
      const res = await useCases.mintToken.execute(current.tenantId, email, role);
      if (!res.ok) {
        setState((prev) => ({ ...prev, isMintingToken: false }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }
      saveForemanSession({
        tenantId: res.value.tenantId,
        email: res.value.email,
        role: res.value.role,
        accessToken: res.value.accessToken,
      });
      await loadContext();
      setState((prev) => ({ ...prev, isMintingToken: false }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Activated signed HS256 JWT for ${res.value.email} (${res.value.role}).`,
      });
    },
    [useCases, loadContext],
  );

  const handleClearJwtSession = useCallback(async () => {
    const current = getForemanSession();
    saveForemanSession({
      ...current,
      accessToken: null,
    });
    await loadContext();
    setPendingAction({
      type: "SHOW_TOAST",
      level: "info",
      message: "Switched back to local dev header authentication.",
    });
  }, [loadContext]);

  const dispatch = useCallback(
    (intent: TeamIntent) => {
      switch (intent.type) {
        case "LOAD_TEAM_CONTEXT":
          void loadContext();
          break;
        case "CREATE_USER":
          void handleCreateUser(intent.command);
          break;
        case "UPDATE_USER_ROLE":
          void handleUpdateUserRole(intent.userId, intent.role);
          break;
        case "DELETE_USER":
          void handleDeleteUser(intent.userId);
          break;
        case "MINT_AND_ACTIVATE_JWT":
          void handleMintAndActivateJwt(intent.email, intent.role);
          break;
        case "CLEAR_JWT_SESSION":
          void handleClearJwtSession();
          break;
      }
    },
    [
      loadContext,
      handleCreateUser,
      handleUpdateUserRole,
      handleDeleteUser,
      handleMintAndActivateJwt,
      handleClearJwtSession,
    ],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    dispatch({ type: "LOAD_TEAM_CONTEXT" });
  }, [dispatch]);

  return {
    state,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
