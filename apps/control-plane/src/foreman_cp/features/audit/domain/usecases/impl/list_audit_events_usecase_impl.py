from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditDecision,
    AuditEventEntity,
)
from foreman_cp.features.audit.domain.repositories.audit_repository import AuditRepository
from foreman_cp.features.audit.domain.usecases.list_audit_events_usecase import (
    ListAuditEventsUseCase,
)


class ListAuditEventsUseCaseImpl(ListAuditEventsUseCase):
    def __init__(self, repository: AuditRepository) -> None:
        self._repository = repository

    async def execute(
        self,
        tenant_id: UUID,
        decision_filter: AuditDecision | None = None,
        limit: int = 100,
    ) -> Result[list[AuditEventEntity]]:
        bounded_limit = max(1, min(limit, 500))
        return await self._repository.list_events(
            tenant_id=tenant_id,
            decision_filter=decision_filter,
            limit=bounded_limit,
        )
