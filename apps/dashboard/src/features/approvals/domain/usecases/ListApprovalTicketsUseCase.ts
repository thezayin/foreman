import { Result } from "@/core/result/Result";
import {
  ApprovalStatus,
  ApprovalTicketEntity,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";

export interface ListApprovalTicketsUseCase {
  execute(
    statusFilter: ApprovalStatus | "all",
  ): Promise<Result<readonly ApprovalTicketEntity[]>>;
}
