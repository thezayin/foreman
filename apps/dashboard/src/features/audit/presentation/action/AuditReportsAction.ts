import { AuditExportFileEntity } from "@/features/audit/domain/entities/AuditEntity";

export type AuditReportsAction =
  | {
      readonly type: "SHOW_TOAST";
      readonly message: string;
      readonly level: "info" | "error";
    }
  | {
      readonly type: "DOWNLOAD_FILE";
      readonly file: AuditExportFileEntity;
    };
