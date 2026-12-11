from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditComplianceReportEntity,
)


class BuildAuditReportUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[AuditComplianceReportEntity]:
        raise NotImplementedError
