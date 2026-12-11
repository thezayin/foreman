import {
  ApprovalStatus,
  ApprovalTicketEntity,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";

export interface ApprovalsQueueState {
  readonly isLoading: boolean;
  readonly processingTicketId: string | null;
  readonly statusFilter: ApprovalStatus | "all";
  readonly tickets: readonly ApprovalTicketEntity[];
  readonly errorBanner: string | null;
}

export const initialApprovalsQueueState: ApprovalsQueueState = {
  isLoading: true,
  processingTicketId: null,
  statusFilter: "all",
  tickets: [],
  errorBanner: null,
};
