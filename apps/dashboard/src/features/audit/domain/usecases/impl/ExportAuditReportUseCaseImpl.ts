import { Result } from "@/core/result/Result";
import { AuditExportFileEntity } from "@/features/audit/domain/entities/AuditEntity";
import { AuditRepository } from "@/features/audit/domain/repositories/AuditRepository";
import { ExportAuditReportUseCase } from "@/features/audit/domain/usecases/ExportAuditReportUseCase";

export class ExportAuditReportUseCaseImpl implements ExportAuditReportUseCase {
  constructor(private readonly repository: AuditRepository) {}

  async execute(format: "csv" | "json"): Promise<Result<AuditExportFileEntity>> {
    return this.repository.exportReport(format);
  }
}
