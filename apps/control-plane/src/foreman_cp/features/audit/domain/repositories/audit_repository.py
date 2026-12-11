from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditDecision,
    AuditEventEntity,
)


class AuditRepository(ABC):
    @abstractmethod
    async def list_events(
        self,
        tenant_id: UUID,
        decision_filter: AuditDecision | None = None,
        limit: int = 100,
    ) -> Result[list[AuditEventEntity]]:
        raise NotImplementedError

    @abstractmethod
    async def get_all_events_ordered(
        self,
        tenant_id: UUID,
    ) -> Result[list[AuditEventEntity]]:
        raise NotImplementedError
