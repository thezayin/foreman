from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditDecision,
    AuditEventEntity,
)


class ListAuditEventsUseCase(ABC):
    @abstractmethod
    async def execute(
        self,
        tenant_id: UUID,
        decision_filter: AuditDecision | None = None,
        limit: int = 100,
    ) -> Result[list[AuditEventEntity]]:
        raise NotImplementedError
