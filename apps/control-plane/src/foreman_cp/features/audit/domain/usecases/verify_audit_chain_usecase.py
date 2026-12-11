from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditChainVerificationEntity,
)


class VerifyAuditChainUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[AuditChainVerificationEntity]:
        raise NotImplementedError
