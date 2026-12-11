from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalStatus,
    ApprovalTicketEntity,
)


class ApprovalRepository(ABC):
    @abstractmethod
    async def list_tickets(
        self,
        tenant_id: UUID,
        status_filter: ApprovalStatus | None = None,
    ) -> Result[list[ApprovalTicketEntity]]:
        raise NotImplementedError

    @abstractmethod
    async def approve_and_replay(
        self,
        tenant_id: UUID,
        ticket_id: UUID,
        reviewer_email: str,
        comment: str | None,
    ) -> Result[ApprovalTicketEntity]:
        raise NotImplementedError

    @abstractmethod
    async def reject_ticket(
        self,
        tenant_id: UUID,
        ticket_id: UUID,
        reviewer_email: str,
        comment: str | None,
    ) -> Result[ApprovalTicketEntity]:
        raise NotImplementedError
