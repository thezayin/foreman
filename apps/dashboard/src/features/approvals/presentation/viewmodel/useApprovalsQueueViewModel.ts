"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { getAppEnvConfig } from "@/core/config/env";
import { ApprovalRepositoryImpl } from "@/features/approvals/data/repositories/ApprovalRepositoryImpl";
import {
  ApprovalStatus,
  DecideApprovalCommand,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";
import { ApproveApprovalTicketUseCaseImpl } from "@/features/approvals/domain/usecases/impl/ApproveApprovalTicketUseCaseImpl";
import { ListApprovalTicketsUseCaseImpl } from "@/features/approvals/domain/usecases/impl/ListApprovalTicketsUseCaseImpl";
import { RejectApprovalTicketUseCaseImpl } from "@/features/approvals/domain/usecases/impl/RejectApprovalTicketUseCaseImpl";
import { ApprovalsQueueAction } from "@/features/approvals/presentation/action/ApprovalsQueueAction";
import { ApprovalsQueueIntent } from "@/features/approvals/presentation/intent/ApprovalsQueueIntent";
import {
  ApprovalsQueueState,
  initialApprovalsQueueState,
} from "@/features/approvals/presentation/state/ApprovalsQueueState";

export function useApprovalsQueueViewModel() {
  const [state, setState] = useState<ApprovalsQueueState>(initialApprovalsQueueState);
  const [pendingAction, setPendingAction] = useState<ApprovalsQueueAction | null>(null);

  const useCases = useMemo(() => {
    const envConfig = getAppEnvConfig();
    const repository = new ApprovalRepositoryImpl(envConfig);
    return {
      listTickets: new ListApprovalTicketsUseCaseImpl(repository),
      approveTicket: new ApproveApprovalTicketUseCaseImpl(repository),
      rejectTicket: new RejectApprovalTicketUseCaseImpl(repository),
    };
  }, []);

  const loadTickets = useCallback(
    async (filter: ApprovalStatus | "all") => {
      setState((prev) => ({
        ...prev,
        isLoading: true,
        statusFilter: filter,
        errorBanner: null,
      }));
      const res = await useCases.listTickets.execute(filter);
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
        tickets: res.value,
        errorBanner: null,
      }));
    },
    [useCases],
  );

  const handleApproveTicket = useCallback(
    async (command: DecideApprovalCommand) => {
      setState((prev) => ({ ...prev, processingTicketId: command.ticketId }));
      const res = await useCases.approveTicket.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, processingTicketId: null }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        processingTicketId: null,
        tickets: prev.tickets.map((t) => (t.id === command.ticketId ? res.value : t)),
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Approved & replayed "${res.value.toolName}" (Upstream HTTP ${res.value.replayStatusCode ?? 200}).`,
      });
    },
    [useCases],
  );

  const handleRejectTicket = useCallback(
    async (command: DecideApprovalCommand) => {
      setState((prev) => ({ ...prev, processingTicketId: command.ticketId }));
      const res = await useCases.rejectTicket.execute(command);
      if (!res.ok) {
        setState((prev) => ({ ...prev, processingTicketId: null }));
        setPendingAction({
          type: "SHOW_TOAST",
          level: "error",
          message: res.error.message,
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        processingTicketId: null,
        tickets: prev.tickets.map((t) => (t.id === command.ticketId ? res.value : t)),
      }));
      setPendingAction({
        type: "SHOW_TOAST",
        level: "info",
        message: `Rejected held action "${res.value.toolName}".`,
      });
    },
    [useCases],
  );

  const dispatch = useCallback(
    (intent: ApprovalsQueueIntent) => {
      switch (intent.type) {
        case "LOAD_TICKETS":
          void loadTickets(state.statusFilter);
          break;
        case "CHANGE_STATUS_FILTER":
          void loadTickets(intent.statusFilter);
          break;
        case "APPROVE_TICKET":
          void handleApproveTicket(intent.command);
          break;
        case "REJECT_TICKET":
          void handleRejectTicket(intent.command);
          break;
      }
    },
    [loadTickets, state.statusFilter, handleApproveTicket, handleRejectTicket],
  );

  const consumeAction = useCallback(() => {
    setPendingAction(null);
  }, []);

  useEffect(() => {
    void loadTickets("all");
  }, [loadTickets]);

  return {
    state,
    dispatch,
    pendingAction,
    consumeAction,
  };
}
