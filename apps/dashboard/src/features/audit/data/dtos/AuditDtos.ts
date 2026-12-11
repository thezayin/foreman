import { AuditDecision } from "@/features/audit/domain/entities/AuditEntity";

export interface AuditEventResponseDto {
  readonly id: string;
  readonly tenant_id: string;
  readonly sequence_num: number;
  readonly agent_id: string | null;
  readonly agent_name: string;
  readonly policy_id: string | null;
  readonly target_system: string;
  readonly tool_name: string;
  readonly decision: AuditDecision;
  readonly reason: string | null;
  readonly estimated_cost_usd: number;
  readonly prev_hash: string;
  readonly event_hash: string;
  readonly created_at: string;
}

export interface AuditChainVerificationResponseDto {
  readonly valid: boolean;
  readonly total_events: number;
  readonly genesis_prev_hash: string;
  readonly latest_event_hash: string | null;
  readonly broken_at_sequence: number | null;
  readonly failure_reason: string | null;
}
