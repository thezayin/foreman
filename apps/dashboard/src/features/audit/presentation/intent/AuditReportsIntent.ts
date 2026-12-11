import { AuditDecision } from "@/features/audit/domain/entities/AuditEntity";

export type AuditReportsIntent =
  | { readonly type: "LOAD_AUDIT_LEDGER" }
  | { readonly type: "CHANGE_DECISION_FILTER"; readonly decisionFilter: AuditDecision | "ALL" }
  | { readonly type: "EXPORT_COMPLIANCE_REPORT"; readonly format: "csv" | "json" };
