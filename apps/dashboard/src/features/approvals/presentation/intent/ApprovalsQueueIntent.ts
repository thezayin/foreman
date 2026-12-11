import {
  ApprovalStatus,
  DecideApprovalCommand,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";

export type ApprovalsQueueIntent =
  | { readonly type: "LOAD_TICKETS" }
  | { readonly type: "CHANGE_STATUS_FILTER"; readonly statusFilter: ApprovalStatus | "all" }
  | { readonly type: "APPROVE_TICKET"; readonly command: DecideApprovalCommand }
  | { readonly type: "REJECT_TICKET"; readonly command: DecideApprovalCommand };
