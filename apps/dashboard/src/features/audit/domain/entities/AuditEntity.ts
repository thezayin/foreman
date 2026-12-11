export type AuditDecision = "ALLOW" | "HOLD" | "BLOCK" | "APPROVE" | "REJECT";

export interface AuditEventEntity {
  readonly id: string;
  readonly tenantId: string;
  readonly sequenceNum: number;
  readonly agentId: string | null;
  readonly agentName: string;
  readonly policyId: string | null;
  readonly targetSystem: string;
  readonly toolName: string;
  readonly decision: AuditDecision;
  readonly reason: string | null;
  readonly estimatedCostUsd: number;
  readonly prevHash: string;
  readonly eventHash: string;
  readonly createdAt: string;
}

export interface AuditChainVerificationEntity {
  readonly valid: boolean;
  readonly totalEvents: number;
  readonly genesisPrevHash: string;
  readonly latestEventHash: string | null;
  readonly brokenAtSequence: number | null;
  readonly failureReason: string | null;
}

export interface AuditExportFileEntity {
  readonly filename: string;
  readonly content: string;
  readonly mimeType: string;
}
