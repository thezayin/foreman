import { AppEnvConfig } from "@/core/config/env";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import {
  AuditChainVerificationResponseDto,
  AuditEventResponseDto,
} from "@/features/audit/data/dtos/AuditDtos";
import { AuditMapper } from "@/features/audit/data/mappers/AuditMapper";
import {
  AuditChainVerificationEntity,
  AuditDecision,
  AuditEventEntity,
  AuditExportFileEntity,
} from "@/features/audit/domain/entities/AuditEntity";
import { AuditError } from "@/features/audit/domain/errors/AuditError";
import { AuditRepository } from "@/features/audit/domain/repositories/AuditRepository";

export class AuditRepositoryImpl implements AuditRepository {
  constructor(private readonly envConfig: AppEnvConfig) {}

  async listEvents(
    decisionFilter: AuditDecision | "ALL",
  ): Promise<Result<readonly AuditEventEntity[]>> {
    try {
      const query =
        decisionFilter === "ALL"
          ? "?limit=150"
          : `?decision=${encodeURIComponent(decisionFilter)}&limit=150`;
      const dtos = await requestJsonWithTimeout<readonly AuditEventResponseDto[]>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/audit/events${query}`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(dtos.map((dto) => AuditMapper.toEventEntity(dto)));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to load audit events";
      return failure(new AuditError(detail, detail));
    }
  }

  async verifyChain(): Promise<Result<AuditChainVerificationEntity>> {
    try {
      const dto = await requestJsonWithTimeout<AuditChainVerificationResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/audit/verify`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(AuditMapper.toVerificationEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to verify audit hash chain";
      return failure(new AuditError(detail, detail));
    }
  }

  async exportReport(format: "csv" | "json"): Promise<Result<AuditExportFileEntity>> {
    try {
      const response = await fetch(
        `${this.envConfig.controlPlaneBaseUrl}/v1/audit/export?format=${format}`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          cache: "no-store",
        },
      );
      if (!response.ok) {
        throw new Error(`Export failed with HTTP ${response.status}`);
      }
      const content = await response.text();
      return success({
        filename: format === "csv" ? "foreman-audit-report.csv" : "foreman-audit-report.json",
        content,
        mimeType: format === "csv" ? "text/csv;charset=utf-8" : "application/json",
      });
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to export compliance report";
      return failure(new AuditError(detail, detail));
    }
  }
}
