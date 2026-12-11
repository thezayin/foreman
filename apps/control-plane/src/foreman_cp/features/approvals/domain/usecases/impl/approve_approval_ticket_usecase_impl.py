from foreman_cp.core.result.result import Result
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalTicketEntity,
)
from foreman_cp.features.approvals.domain.repositories.approval_repository import (
    ApprovalRepository,
)
from foreman_cp.features.approvals.domain.usecases.approve_approval_ticket_usecase import (
    ApproveApprovalTicketUseCase,
    ApproveTicketInput,
)


class ApproveApprovalTicketUseCaseImpl(ApproveApprovalTicketUseCase):
    def __init__(self, repository: ApprovalRepository) -> None:
        self._repository = repository

    async def execute(self, command: ApproveTicketInput) -> Result[ApprovalTicketEntity]:
        reviewer = command.reviewer_email.strip() or "operator@foreman.local"
        clean_comment = command.comment.strip() if command.comment else None
        return await self._repository.approve_and_replay(
            tenant_id=command.tenant_id,
            ticket_id=command.ticket_id,
            reviewer_email=reviewer,
            comment=clean_comment,
        )
