import { AppEnvConfig } from "@/core/config/env";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import { ApprovalTicketResponseDto } from "@/features/approvals/data/dtos/ApprovalDtos";
import { ApprovalMapper } from "@/features/approvals/data/mappers/ApprovalMapper";
import {
  ApprovalStatus,
  ApprovalTicketEntity,
  DecideApprovalCommand,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";
import { ApprovalError } from "@/features/approvals/domain/errors/ApprovalError";
import { ApprovalRepository } from "@/features/approvals/domain/repositories/ApprovalRepository";

export class ApprovalRepositoryImpl implements ApprovalRepository {
  constructor(private readonly envConfig: AppEnvConfig) {}

  async listTickets(
    statusFilter: ApprovalStatus | "all",
  ): Promise<Result<readonly ApprovalTicketEntity[]>> {
    try {
      const query = statusFilter === "all" ? "" : `?status=${encodeURIComponent(statusFilter)}`;
      const dtos = await requestJsonWithTimeout<readonly ApprovalTicketResponseDto[]>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/approvals${query}`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(dtos.map((dto) => ApprovalMapper.toEntity(dto)));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to load approval queue";
      return failure(new ApprovalError(detail, detail));
    }
  }

  async approveTicket(
    command: DecideApprovalCommand,
  ): Promise<Result<ApprovalTicketEntity>> {
    try {
      const dto = await requestJsonWithTimeout<ApprovalTicketResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/approvals/${command.ticketId}/approve`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: ApprovalMapper.toDecideDto(command),
          timeoutMs: 15000,
        },
      );
      return success(ApprovalMapper.toEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to approve and replay ticket";
      return failure(new ApprovalError(detail, detail));
    }
  }

  async rejectTicket(
    command: DecideApprovalCommand,
  ): Promise<Result<ApprovalTicketEntity>> {
    try {
      const dto = await requestJsonWithTimeout<ApprovalTicketResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/approvals/${command.ticketId}/reject`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: ApprovalMapper.toDecideDto(command),
        },
      );
      return success(ApprovalMapper.toEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to reject approval ticket";
      return failure(new ApprovalError(detail, detail));
    }
  }
}
