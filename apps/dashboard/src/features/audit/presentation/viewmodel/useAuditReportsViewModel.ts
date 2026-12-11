"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getAppEnvConfig } from "@/core/config/env";
import { AuditRepositoryImpl } from "@/features/audit/data/repositories/AuditRepositoryImpl";
import { AuditDecision } from "@/features/audit/domain/entities/AuditEntity";
import { ExportAuditReportUseCaseImpl } from "@/features/audit/domain/usecases/impl/ExportAuditReportUseCaseImpl";
import { ListAuditEventsUseCaseImpl } from "@/features/audit/domain/usecases/impl/ListAuditEventsUseCaseImpl";
import { VerifyAuditChainUseCaseImpl } from "@/features/audit/domain/usecases/impl/VerifyAuditChainUseCaseImpl";
import { AuditReportsAction } from "@/features/audit/presentation/action/AuditReportsAction";
import { AuditReportsIntent } from "@/features/audit/presentation/intent/AuditReportsIntent";
import {
  AuditReportsState,
  initialAuditReportsState,
} from "@/features/audit/presentation/state/AuditReportsState";

export function useAuditReportsViewModel() {
  const [state, setState] = useState<AuditReportsState>(initialAuditReportsState);
  const [pendingAction, setPendingAction] = useState<AuditReportsAction | null>(null);

  const useCases = useMemo(() => {
    const envConfig = getAppEnvConfig();
    const repository = new AuditRepositoryImpl(envConfig);
    return {
      listEvents: new ListAuditEventsUseCaseImpl(repository),
      verifyChain: new VerifyAuditChainUseCaseImpl(repository),
      exportReport: new ExportAuditReportUseCaseImpl(repository),
    };
  }, []);

  const loadLedger = useCallback(
    async (filter: AuditDecision | "ALL") => {
      setState((prev) => ({
        ...prev,
        isLoading: true,
        decisionFilter: filter,
        errorBanner: null,
      }));

      const [eventsRes, verifyRes] = await Promise.all([
        useCases.listEvents.execute(filter),
        useCases.verifyChain.execute(),
      ]);

      if (!eventsRes.ok || !verifyRes.ok) {
        const msg = !eventsRes.ok
          ? eventsRes.error.message
          : !verifyRes.ok
            ? verifyRes.error.message
            : "Failed to load audit ledger";
        setState((prev) => ({
          ...prev,
          isLoading: false,
          errorBanner: msg,
        }));
        return;
      }

      setState((prev) => ({
        ...prev,
        isLoading: false,
        events: eventsRes.value,
        verification: verifyRes.value,
        errorBanner: null,
      }));
    },
    [useCases],
  );

  const handleExport = useCallback(
    async (format: "csv" | "json") => {
      setState((prev) => ({ ...prev, isExporting: true }));
      const res = await useCases.exportReport.execute(format);
      if (!res.ok) {
        setState((prev) => ({ ...prev, isExporting: false }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      setState((prev) => ({ ...prev, isExporting: false }));
      setPendingAction({
        type: "DOWNLOAD_FILE",
        file: res.value,
      });
    },
    [useCases],
  );

  const dispatch = useCallback(
    (intent: AuditReportsIntent) => {
      switch (intent.type) {
        case "LOAD_AUDIT_LEDGER":
          void loadLedger(state.decisionFilter);
          break;
        case "CHANGE_DECISION_FILTER":
          void loadLedger(intent.decisionFilter);
          break;
        case "EXPORT_COMPLIANCE_REPORT":
          void handleExport(intent.format);
          break;
      }
    },
    [loadLedger, state.decisionFilter, handleExport],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    void loadLedger("ALL");
  }, [loadLedger]);

  return {
    state,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
