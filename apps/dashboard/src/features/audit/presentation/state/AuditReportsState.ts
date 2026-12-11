import {
  AuditChainVerificationEntity,
  AuditDecision,
  AuditEventEntity,
} from "@/features/audit/domain/entities/AuditEntity";

export interface AuditReportsState {
  readonly isLoading: boolean;
  readonly isExporting: boolean;
  readonly decisionFilter: AuditDecision | "ALL";
  readonly verification: AuditChainVerificationEntity | null;
  readonly events: readonly AuditEventEntity[];
  readonly errorBanner: string | null;
}

export const initialAuditReportsState: AuditReportsState = {
  isLoading: true,
  isExporting: false,
  decisionFilter: "ALL",
  verification: null,
  events: [],
  errorBanner: null,
};
