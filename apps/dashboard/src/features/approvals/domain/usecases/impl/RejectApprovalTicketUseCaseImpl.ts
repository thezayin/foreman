import { failure, Result } from "@/core/result/Result";
import {
  ApprovalTicketEntity,
  DecideApprovalCommand,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";
import { ApprovalError } from "@/features/approvals/domain/errors/ApprovalError";
import { ApprovalRepository } from "@/features/approvals/domain/repositories/ApprovalRepository";
import { RejectApprovalTicketUseCase } from "@/features/approvals/domain/usecases/RejectApprovalTicketUseCase";

export class RejectApprovalTicketUseCaseImpl implements RejectApprovalTicketUseCase {
  constructor(private readonly repository: ApprovalRepository) {}

  async execute(command: DecideApprovalCommand): Promise<Result<ApprovalTicketEntity>> {
    if (!command.reviewerEmail.trim()) {
      return failure(new ApprovalError("Reviewer email is required to reject a ticket"));
    }
    return this.repository.rejectTicket(command);
  }
}
