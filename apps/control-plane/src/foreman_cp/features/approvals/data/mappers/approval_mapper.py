from foreman_cp.features.approvals.data.dtos.approval_dtos import ApprovalTicketResponseDto
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalTicketEntity,
)


class ApprovalMapper:
    @staticmethod
    def to_response_dto(entity: ApprovalTicketEntity) -> ApprovalTicketResponseDto:
        return ApprovalTicketResponseDto(
            id=str(entity.id),
            tenant_id=str(entity.tenant_id),
            agent_id=str(entity.agent_id),
            policy_id=str(entity.policy_id) if entity.policy_id else None,
            credential_id=str(entity.credential_id) if entity.credential_id else None,
            idempotency_key=entity.idempotency_key,
            target_system=entity.target_system,
            tool_name=entity.tool_name,
            http_method=entity.http_method,
            request_path=entity.request_path,
            raw_query=entity.raw_query,
            summary=entity.summary,
            status=entity.status,
            decided_by_email=entity.decided_by_email,
            decision_comment=entity.decision_comment,
            decided_at=(
                entity.decided_at.isoformat().replace("+00:00", "Z")
                if entity.decided_at
                else None
            ),
            replay_status_code=entity.replay_status_code,
            replay_response_body=entity.replay_response_body,
            expires_at=entity.expires_at.isoformat().replace("+00:00", "Z"),
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
        )
