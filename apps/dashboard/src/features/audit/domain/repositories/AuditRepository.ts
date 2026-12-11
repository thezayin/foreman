import { Result } from "@/core/result/Result";
import {
  AuditChainVerificationEntity,
  AuditDecision,
  AuditEventEntity,
  AuditExportFileEntity,
} from "@/features/audit/domain/entities/AuditEntity";

export interface AuditRepository {
  listEvents(
    decisionFilter: AuditDecision | "ALL",
  ): Promise<Result<readonly AuditEventEntity[]>>;
  verifyChain(): Promise<Result<AuditChainVerificationEntity>>;
  exportReport(format: "csv" | "json"): Promise<Result<AuditExportFileEntity>>;
}
