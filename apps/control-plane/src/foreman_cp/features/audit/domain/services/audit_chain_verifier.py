from abc import ABC, abstractmethod

from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditChainVerificationEntity,
    AuditEventEntity,
)


class AuditChainVerifier(ABC):
    @abstractmethod
    def verify_chain(self, ordered_events: list[AuditEventEntity]) -> AuditChainVerificationEntity:
        raise NotImplementedError
