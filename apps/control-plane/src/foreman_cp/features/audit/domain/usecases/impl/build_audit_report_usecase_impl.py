from datetime import UTC, datetime
from decimal import Decimal
from uuid import UUID

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditComplianceReportEntity,
)
from foreman_cp.features.audit.domain.repositories.audit_repository import AuditRepository
from foreman_cp.features.audit.domain.services.audit_chain_verifier import AuditChainVerifier
from foreman_cp.features.audit.domain.usecases.build_audit_report_usecase import (
    BuildAuditReportUseCase,
)


class BuildAuditReportUseCaseImpl(BuildAuditReportUseCase):
    def __init__(
        self,
        repository: AuditRepository,
        verifier: AuditChainVerifier,
    ) -> None:
        self._repository = repository
        self._verifier = verifier

    async def execute(self, tenant_id: UUID) -> Result[AuditComplianceReportEntity]:
        events_res = await self._repository.get_all_events_ordered(tenant_id)
        if isinstance(events_res, Failure):
            return events_res

        events = events_res.value
        verification = self._verifier.verify_chain(events)

        counts: dict[str, int] = {
            "ALLOW": 0,
            "HOLD": 0,
            "BLOCK": 0,
            "APPROVE": 0,
            "REJECT": 0,
        }
        settled_spend = Decimal(0)

        for ev in events:
            counts[ev.decision] = counts.get(ev.decision, 0) + 1
            if ev.decision in ("ALLOW", "APPROVE"):
                settled_spend += ev.estimated_cost_usd

        report = AuditComplianceReportEntity(
            tenant_id=tenant_id,
            generated_at=datetime.now(UTC),
            chain_verification=verification,
            decision_counts=counts,
            total_settled_spend_usd=settled_spend,
            events=list(reversed(events)),
        )
        return Success(report)
