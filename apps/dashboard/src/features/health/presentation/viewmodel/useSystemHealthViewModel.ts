"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getAppEnvConfig } from "@/core/config/env";
import { HealthRepositoryImpl } from "@/features/health/data/repositories/HealthRepositoryImpl";
import { SystemHealthEntity } from "@/features/health/domain/entities/SystemHealthEntity";
import { CheckSystemHealthUseCaseImpl } from "@/features/health/domain/usecases/impl/CheckSystemHealthUseCaseImpl";
import { SystemHealthAction } from "@/features/health/presentation/action/SystemHealthAction";
import { SystemHealthIntent } from "@/features/health/presentation/intent/SystemHealthIntent";
import {
  initialSystemHealthState,
  SystemHealthState,
} from "@/features/health/presentation/state/SystemHealthState";

export function useSystemHealthViewModel() {
  const [state, setState] = useState<SystemHealthState>(initialSystemHealthState);
  const [pendingAction, setPendingAction] = useState<SystemHealthAction | null>(null);

  const useCase = useMemo(() => {
    const envConfig = getAppEnvConfig();
    const repository = new HealthRepositoryImpl();
    return new CheckSystemHealthUseCaseImpl(repository, envConfig);
  }, []);

  const executeCheck = useCallback(
    async (notifyUser: boolean) => {
      setState((prev) => ({ ...prev, isLoading: true }));

      const results = await useCase.executeAll();
      const serviceLabels: Record<"gateway" | "control-plane", string> = {
        gateway: "foreman-gateway",
        "control-plane": "foreman-control-plane",
      };
      const serviceKeys: readonly ("gateway" | "control-plane")[] = [
        "gateway",
        "control-plane",
      ];

      const resolvedServices: SystemHealthEntity[] = results.map((res, index) => {
        const key = serviceKeys[index] ?? "gateway";
        if (res.ok) {
          return res.value;
        }
        return {
          serviceKey: key,
          serviceName: serviceLabels[key],
          status: "unreachable",
          region: "eu-west-2",
          dependencies: [
            {
              name: "http-endpoint",
              healthy: false,
              latencyMs: 0,
              detail: res.error.detail ?? res.error.message,
            },
          ],
          checkedAt: new Date().toISOString(),
        };
      });

      const hasUnhealthy = resolvedServices.some((s) => s.status !== "healthy");

      setState({
        isLoading: false,
        services: resolvedServices,
        lastUpdatedAt: new Date().toISOString(),
      });

      if (notifyUser) {
        setPendingAction({
          type: "SHOW_TOAST",
          level: hasUnhealthy ? "error" : "info",
          message: hasUnhealthy
            ? "One or more Foreman services are unreachable."
            : "All Foreman planes verified healthy.",
        });
      }
    },
    [useCase],
  );

  const dispatch = useCallback(
    (intent: SystemHealthIntent) => {
      switch (intent.type) {
        case "LOAD_SYSTEM_HEALTH":
          void executeCheck(false);
          break;
        case "REFRESH_SYSTEM_HEALTH":
          void executeCheck(true);
          break;
      }
    },
    [executeCheck],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    dispatch({ type: "LOAD_SYSTEM_HEALTH" });
  }, [dispatch]);

  return {
    state,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
