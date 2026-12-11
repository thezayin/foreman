import { Result } from "@/core/result/Result";
import {
  ApprovalStatus,
  ApprovalTicketEntity,
  DecideApprovalCommand,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";

export interface ApprovalRepository {
  listTickets(
    statusFilter: ApprovalStatus | "all",
  ): Promise<Result<readonly ApprovalTicketEntity[]>>;
  approveTicket(command: DecideApprovalCommand): Promise<Result<ApprovalTicketEntity>>;
  rejectTicket(command: DecideApprovalCommand): Promise<Result<ApprovalTicketEntity>>;
}
