from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalStatus,
    ApprovalTicketEntity,
)


class ListApprovalTicketsUseCase(ABC):
    @abstractmethod
    async def execute(
        self,
        tenant_id: UUID,
        status_filter: ApprovalStatus | None = None,
    ) -> Result[list[ApprovalTicketEntity]]:
        raise NotImplementedError
