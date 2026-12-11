import {
  ApprovalTicketResponseDto,
  DecideApprovalRequestDto,
} from "@/features/approvals/data/dtos/ApprovalDtos";
import {
  ApprovalTicketEntity,
  ApprovalTicketSummary,
  DecideApprovalCommand,
} from "@/features/approvals/domain/entities/ApprovalTicketEntity";

export class ApprovalMapper {
  static toDecideDto(command: DecideApprovalCommand): DecideApprovalRequestDto {
    return {
      reviewer_email: command.reviewerEmail.trim(),
      comment: command.comment?.trim() ? command.comment.trim() : null,
    };
  }

  static toEntity(dto: ApprovalTicketResponseDto): ApprovalTicketEntity {
    const rawSummary = dto.summary;
    const reasonsRaw = rawSummary.reasons;
    const reasons: string[] = Array.isArray(reasonsRaw)
      ? reasonsRaw.map((item) => String(item))
      : [];

    const summary: ApprovalTicketSummary = {
      agentName:
        typeof rawSummary.agent_name === "string" ? rawSummary.agent_name : dto.agent_id,
      teamName: typeof rawSummary.team_name === "string" ? rawSummary.team_name : "default",
      method: typeof rawSummary.method === "string" ? rawSummary.method : dto.http_method,
      path: typeof rawSummary.path === "string" ? rawSummary.path : dto.request_path,
      toolName: typeof rawSummary.tool_name === "string" ? rawSummary.tool_name : dto.tool_name,
      reasons,
    };

    return {
      id: dto.id,
      tenantId: dto.tenant_id,
      agentId: dto.agent_id,
      policyId: dto.policy_id,
      credentialId: dto.credential_id,
      idempotencyKey: dto.idempotency_key,
      targetSystem: dto.target_system,
      toolName: dto.tool_name,
      httpMethod: dto.http_method,
      requestPath: dto.request_path,
      rawQuery: dto.raw_query,
      summary,
      status: dto.status,
      decidedByEmail: dto.decided_by_email,
      decisionComment: dto.decision_comment,
      decidedAt: dto.decided_at,
      replayStatusCode: dto.replay_status_code,
      replayResponseBody: dto.replay_response_body,
      expiresAt: dto.expires_at,
      createdAt: dto.created_at,
    };
  }
}
