from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalTicketEntity,
)


@dataclass(frozen=True)
class ApproveTicketInput:
    tenant_id: UUID
    ticket_id: UUID
    reviewer_email: str
    comment: str | None


class ApproveApprovalTicketUseCase(ABC):
    @abstractmethod
    async def execute(self, command: ApproveTicketInput) -> Result[ApprovalTicketEntity]:
        raise NotImplementedError
