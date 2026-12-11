import { Result } from "@/core/result/Result";
import {
  ApprovalTicketEntity,
  DecideApprovalCommand,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";

export interface RejectApprovalTicketUseCase {
  execute(command: DecideApprovalCommand): Promise<Result<ApprovalTicketEntity>>;
}
