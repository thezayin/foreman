from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalStatus,
    ApprovalTicketEntity,
)
from foreman_cp.features.approvals.domain.repositories.approval_repository import (
    ApprovalRepository,
)
from foreman_cp.features.approvals.domain.usecases.list_approval_tickets_usecase import (
    ListApprovalTicketsUseCase,
)


class ListApprovalTicketsUseCaseImpl(ListApprovalTicketsUseCase):
    def __init__(self, repository: ApprovalRepository) -> None:
        self._repository = repository

    async def execute(
        self,
        tenant_id: UUID,
        status_filter: ApprovalStatus | None = None,
    ) -> Result[list[ApprovalTicketEntity]]:
        return await self._repository.list_tickets(tenant_id, status_filter)
