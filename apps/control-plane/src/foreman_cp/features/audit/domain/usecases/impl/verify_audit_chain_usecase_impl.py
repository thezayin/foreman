from uuid import UUID

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditChainVerificationEntity,
)
from foreman_cp.features.audit.domain.repositories.audit_repository import AuditRepository
from foreman_cp.features.audit.domain.services.audit_chain_verifier import AuditChainVerifier
from foreman_cp.features.audit.domain.usecases.verify_audit_chain_usecase import (
    VerifyAuditChainUseCase,
)


class VerifyAuditChainUseCaseImpl(VerifyAuditChainUseCase):
    def __init__(
        self,
        repository: AuditRepository,
        verifier: AuditChainVerifier,
    ) -> None:
        self._repository = repository
        self._verifier = verifier

    async def execute(self, tenant_id: UUID) -> Result[AuditChainVerificationEntity]:
        events_res = await self._repository.get_all_events_ordered(tenant_id)
        if isinstance(events_res, Failure):
            return events_res

        verification = self._verifier.verify_chain(events_res.value)
        return Success(verification)
