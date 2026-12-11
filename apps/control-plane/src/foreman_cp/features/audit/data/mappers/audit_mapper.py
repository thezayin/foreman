import csv
import io

from foreman_cp.features.audit.data.dtos.audit_dtos import (
    AuditChainVerificationResponseDto,
    AuditComplianceReportResponseDto,
    AuditEventResponseDto,
)
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditChainVerificationEntity,
    AuditComplianceReportEntity,
    AuditEventEntity,
)


class AuditMapper:
    @staticmethod
    def to_event_dto(entity: AuditEventEntity) -> AuditEventResponseDto:
        return AuditEventResponseDto(
            id=str(entity.id),
            tenant_id=str(entity.tenant_id),
            sequence_num=entity.sequence_num,
            agent_id=str(entity.agent_id) if entity.agent_id else None,
            agent_name=entity.agent_name,
            policy_id=str(entity.policy_id) if entity.policy_id else None,
            target_system=entity.target_system,
            tool_name=entity.tool_name,
            decision=entity.decision,
            reason=entity.reason,
            estimated_cost_usd=float(entity.estimated_cost_usd),
            payload=entity.payload,
            prev_hash=entity.prev_hash,
            event_hash=entity.event_hash,
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
        )

    @staticmethod
    def to_verification_dto(
        entity: AuditChainVerificationEntity,
    ) -> AuditChainVerificationResponseDto:
        return AuditChainVerificationResponseDto(
            valid=entity.valid,
            total_events=entity.total_events,
            genesis_prev_hash=entity.genesis_prev_hash,
            latest_event_hash=entity.latest_event_hash,
            broken_at_sequence=entity.broken_at_sequence,
            failure_reason=entity.failure_reason,
        )

    @classmethod
    def to_report_dto(
        cls,
        entity: AuditComplianceReportEntity,
    ) -> AuditComplianceReportResponseDto:
        return AuditComplianceReportResponseDto(
            tenant_id=str(entity.tenant_id),
            generated_at=entity.generated_at.isoformat().replace("+00:00", "Z"),
            chain_verification=cls.to_verification_dto(entity.chain_verification),
            decision_counts=entity.decision_counts,
            total_settled_spend_usd=float(entity.total_settled_spend_usd),
            events=[cls.to_event_dto(ev) for ev in entity.events],
        )

    @staticmethod
    def to_csv_text(entity: AuditComplianceReportEntity) -> str:
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(
            [
                "sequence_num",
                "created_at",
                "decision",
                "agent_name",
                "target_system",
                "tool_name",
                "estimated_cost_usd",
                "reason",
                "prev_hash",
                "event_hash",
            ]
        )
        for ev in entity.events:
            writer.writerow(
                [
                    ev.sequence_num,
                    ev.created_at.isoformat().replace("+00:00", "Z"),
                    ev.decision,
                    ev.agent_name,
                    ev.target_system,
                    ev.tool_name,
                    f"{ev.estimated_cost_usd:.6f}",
                    ev.reason or "",
                    ev.prev_hash,
                    ev.event_hash,
                ]
            )
        return buf.getvalue()
