import { ApprovalStatus } from "@/features/approvals/domain/entities/ApprovalTicketEntity";

export interface DecideApprovalRequestDto {
  readonly reviewer_email: string;
  readonly comment: string | null;
}

export interface ApprovalTicketResponseDto {
  readonly id: string;
  readonly tenant_id: string;
  readonly agent_id: string;
  readonly policy_id: string | null;
  readonly credential_id: string | null;
  readonly idempotency_key: string;
  readonly target_system: string;
  readonly tool_name: string;
  readonly http_method: string;
  readonly request_path: string;
  readonly raw_query: string;
  readonly summary: Record<string, unknown>;
  readonly status: ApprovalStatus;
  readonly decided_by_email: string | null;
  readonly decision_comment: string | null;
  readonly decided_at: string | null;
  readonly replay_status_code: number | null;
  readonly replay_response_body: string | null;
  readonly expires_at: string;
  readonly created_at: string;
}
