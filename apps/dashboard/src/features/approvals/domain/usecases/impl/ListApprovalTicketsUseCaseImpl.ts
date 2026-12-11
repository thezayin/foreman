import { Result } from "@/core/result/Result";
import {
  ApprovalStatus,
  ApprovalTicketEntity,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";
import { ApprovalRepository } from "@/features/approvals/domain/repositories/ApprovalRepository";
import { ListApprovalTicketsUseCase } from "@/features/approvals/domain/usecases/ListApprovalTicketsUseCase";

export class ListApprovalTicketsUseCaseImpl implements ListApprovalTicketsUseCase {
  constructor(private readonly repository: ApprovalRepository) {}

  async execute(
    statusFilter: ApprovalStatus | "all",
  ): Promise<Result<readonly ApprovalTicketEntity[]>> {
    return this.repository.listTickets(statusFilter);
  }
}
