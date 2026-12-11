import { Result } from "@/core/result/Result";
import { AuditExportFileEntity } from "@/features/audit/domain/entities/AuditEntity";

export interface ExportAuditReportUseCase {
  execute(format: "csv" | "json"): Promise<Result<AuditExportFileEntity>>;
}
