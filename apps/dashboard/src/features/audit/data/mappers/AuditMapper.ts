import {
  AuditChainVerificationResponseDto,
  AuditEventResponseDto,
} from "@/features/audit/data/dtos/AuditDtos";
import {
  AuditChainVerificationEntity,
  AuditEventEntity,
} from "@/features/audit/domain/entities/AuditEntity";

export class AuditMapper {
  static toEventEntity(dto: AuditEventResponseDto): AuditEventEntity {
    return {
      id: dto.id,
      tenantId: dto.tenant_id,
      sequenceNum: dto.sequence_num,
      agentId: dto.agent_id,
      agentName: dto.agent_name,
      policyId: dto.policy_id,
      targetSystem: dto.target_system,
      toolName: dto.tool_name,
      decision: dto.decision,
      reason: dto.reason,
      estimatedCostUsd: dto.estimated_cost_usd,
      prevHash: dto.prev_hash,
      eventHash: dto.event_hash,
      createdAt: dto.created_at,
    };
  }

  static toVerificationEntity(
    dto: AuditChainVerificationResponseDto,
  ): AuditChainVerificationEntity {
    return {
      valid: dto.valid,
      totalEvents: dto.total_events,
      genesisPrevHash: dto.genesis_prev_hash,
      latestEventHash: dto.latest_event_hash,
      brokenAtSequence: dto.broken_at_sequence,
      failureReason: dto.failure_reason,
    };
  }
}
