export type ApprovalStatus = "pending" | "approved" | "rejected" | "expired";

export interface ApprovalTicketSummary {
  readonly agentName: string;
  readonly teamName: string;
  readonly method: string;
  readonly path: string;
  readonly toolName: string;
  readonly reasons: readonly string[];
}

export interface ApprovalTicketEntity {
  readonly id: string;
  readonly tenantId: string;
  readonly agentId: string;
  readonly policyId: string | null;
  readonly credentialId: string | null;
  readonly idempotencyKey: string;
  readonly targetSystem: string;
  readonly toolName: string;
  readonly httpMethod: string;
  readonly requestPath: string;
  readonly rawQuery: string;
  readonly summary: ApprovalTicketSummary;
  readonly status: ApprovalStatus;
  readonly decidedByEmail: string | null;
  readonly decisionComment: string | null;
  readonly decidedAt: string | null;
  readonly replayStatusCode: number | null;
  readonly replayResponseBody: string | null;
  readonly expiresAt: string;
  readonly createdAt: string;
}

export interface DecideApprovalCommand {
  readonly ticketId: string;
  readonly reviewerEmail: string;
  readonly comment: string | null;
}
