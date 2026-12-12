from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from foreman_cp.core.auth.principal import AuthenticatedPrincipal
from foreman_cp.core.auth.rbac import CurrentPrincipalDep, require_roles
from foreman_cp.core.result.result import Failure
from foreman_cp.features.approvals.data.dtos.approval_dtos import (
    ApprovalTicketResponseDto,
    DecideApprovalRequestDto,
)
from foreman_cp.features.approvals.data.mappers.approval_mapper import ApprovalMapper
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import ApprovalStatus
from foreman_cp.features.approvals.domain.usecases.approve_approval_ticket_usecase import (
    ApproveApprovalTicketUseCase,
    ApproveTicketInput,
)
from foreman_cp.features.approvals.domain.usecases.list_approval_tickets_usecase import (
    ListApprovalTicketsUseCase,
)
from foreman_cp.features.approvals.domain.usecases.reject_approval_ticket_usecase import (
    RejectApprovalTicketUseCase,
    RejectTicketInput,
)

router = APIRouter(prefix="/v1/approvals", tags=["approvals"])


def get_list_approvals_use_case(request: Request) -> ListApprovalTicketsUseCase:
    use_case: ListApprovalTicketsUseCase = request.app.state.list_approvals_use_case
    return use_case


def get_approve_ticket_use_case(request: Request) -> ApproveApprovalTicketUseCase:
    use_case: ApproveApprovalTicketUseCase = request.app.state.approve_ticket_use_case
    return use_case


def get_reject_ticket_use_case(request: Request) -> RejectApprovalTicketUseCase:
    use_case: RejectApprovalTicketUseCase = request.app.state.reject_ticket_use_case
    return use_case


ListApprovalsDep = Annotated[ListApprovalTicketsUseCase, Depends(get_list_approvals_use_case)]
ApproveTicketDep = Annotated[ApproveApprovalTicketUseCase, Depends(get_approve_ticket_use_case)]
RejectTicketDep = Annotated[RejectApprovalTicketUseCase, Depends(get_reject_ticket_use_case)]
ApproverPrincipalDep = Annotated[
    AuthenticatedPrincipal,
    Depends(require_roles("admin", "approver")),
]


@router.get("", response_model=list[ApprovalTicketResponseDto])
async def list_approval_tickets(
    principal: CurrentPrincipalDep,
    use_case: ListApprovalsDep,
    status_filter: Annotated[ApprovalStatus | None, Query(alias="status")] = None,
) -> list[ApprovalTicketResponseDto]:
    result = await use_case.execute(principal.tenant_id, status_filter)
    if isinstance(result, Failure):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=result.error.message,
        )
    return [ApprovalMapper.to_response_dto(ticket) for ticket in result.value]


@router.post("/{ticket_id}/approve", response_model=ApprovalTicketResponseDto)
async def approve_ticket(
    ticket_id: UUID,
    principal: ApproverPrincipalDep,
    use_case: ApproveTicketDep,
    body: DecideApprovalRequestDto | None = None,
) -> ApprovalTicketResponseDto:
    decision_body = body or DecideApprovalRequestDto()
    reviewer = decision_body.reviewer_email or principal.email
    result = await use_case.execute(
        ApproveTicketInput(
            tenant_id=principal.tenant_id,
            ticket_id=ticket_id,
            reviewer_email=reviewer,
            comment=decision_body.comment,
        )
    )
    if isinstance(result, Failure):
        code = status.HTTP_400_BAD_REQUEST
        if result.error.code == "APPROVAL_TICKET_NOT_FOUND":
            code = status.HTTP_404_NOT_FOUND
        elif result.error.code == "APPROVAL_ALREADY_DECIDED":
            code = status.HTTP_409_CONFLICT
        elif result.error.code == "APPROVAL_REPLAY_FAILED":
            code = status.HTTP_502_BAD_GATEWAY
        elif result.error.code == "APPROVAL_STORAGE_ERROR":
            code = status.HTTP_500_INTERNAL_SERVER_ERROR
        detail = (
            f"{result.error.message}: {result.error.cause}"
            if result.error.cause
            else result.error.message
        )
        raise HTTPException(status_code=code, detail=detail)

    return ApprovalMapper.to_response_dto(result.value)


@router.post("/{ticket_id}/reject", response_model=ApprovalTicketResponseDto)
async def reject_ticket(
    ticket_id: UUID,
    principal: ApproverPrincipalDep,
    use_case: RejectTicketDep,
    body: DecideApprovalRequestDto | None = None,
) -> ApprovalTicketResponseDto:
    decision_body = body or DecideApprovalRequestDto()
    reviewer = decision_body.reviewer_email or principal.email
    result = await use_case.execute(
        RejectTicketInput(
            tenant_id=principal.tenant_id,
            ticket_id=ticket_id,
            reviewer_email=reviewer,
            comment=decision_body.comment,
        )
    )
    if isinstance(result, Failure):
        code = status.HTTP_400_BAD_REQUEST
        if result.error.code == "APPROVAL_TICKET_NOT_FOUND":
            code = status.HTTP_404_NOT_FOUND
        elif result.error.code == "APPROVAL_ALREADY_DECIDED":
            code = status.HTTP_409_CONFLICT
        elif result.error.code == "APPROVAL_STORAGE_ERROR":
            code = status.HTTP_500_INTERNAL_SERVER_ERROR
        detail = (
            f"{result.error.message}: {result.error.cause}"
            if result.error.cause
            else result.error.message
        )
        raise HTTPException(status_code=code, detail=detail)

    return ApprovalMapper.to_response_dto(result.value)
