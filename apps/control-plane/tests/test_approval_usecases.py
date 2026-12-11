from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalStatus,
    ApprovalTicketEntity,
)
from foreman_cp.features.approvals.domain.errors.approval_errors import (
    ApprovalAlreadyDecidedError,
)
from foreman_cp.features.approvals.domain.repositories.approval_repository import (
    ApprovalRepository,
)
from foreman_cp.features.approvals.domain.usecases.approve_approval_ticket_usecase import (
    ApproveTicketInput,
)
from foreman_cp.features.approvals.domain.usecases.impl.approve_approval_ticket_usecase_impl import (
    ApproveApprovalTicketUseCaseImpl,
)
from foreman_cp.features.approvals.domain.usecases.impl.reject_approval_ticket_usecase_impl import (
    RejectApprovalTicketUseCaseImpl,
)
from foreman_cp.features.approvals.domain.usecases.reject_approval_ticket_usecase import (
    RejectTicketInput,
)


class StubApprovalRepository(ApprovalRepository):
    def __init__(self, fail_already_decided: bool = False) -> None:
        self.fail_already_decided = fail_already_decided
        self.last_reviewer: str | None = None
        self.last_comment: str | None = None

    async def list_tickets(
        self,
        tenant_id: UUID,
        status_filter: ApprovalStatus | None = None,
    ) -> Result[list[ApprovalTicketEntity]]:
        return Success([])

    async def approve_and_replay(
        self,
        tenant_id: UUID,
        ticket_id: UUID,
        reviewer_email: str,
        comment: str | None,
    ) -> Result[ApprovalTicketEntity]:
        self.last_reviewer = reviewer_email
        self.last_comment = comment
        if self.fail_already_decided:
            return Failure(ApprovalAlreadyDecidedError(str(ticket_id), "approved"))
        return Success(self._sample_ticket(tenant_id, ticket_id, "approved", reviewer_email, comment))

    async def reject_ticket(
        self,
        tenant_id: UUID,
        ticket_id: UUID,
        reviewer_email: str,
        comment: str | None,
    ) -> Result[ApprovalTicketEntity]:
        self.last_reviewer = reviewer_email
        self.last_comment = comment
        return Success(self._sample_ticket(tenant_id, ticket_id, "rejected", reviewer_email, comment))

    @staticmethod
    def _sample_ticket(
        tenant_id: UUID,
        ticket_id: UUID,
        status: ApprovalStatus,
        reviewer_email: str,
        comment: str | None,
    ) -> ApprovalTicketEntity:
        now = datetime.now(UTC)
        return ApprovalTicketEntity(
            id=ticket_id,
            tenant_id=tenant_id,
            agent_id=uuid4(),
            policy_id=uuid4(),
            credential_id=uuid4(),
            idempotency_key="idem-test-1",
            target_system="stripe",
            tool_name="create_payout",
            http_method="POST",
            request_path="/v1/payouts",
            raw_query="",
            summary={"amount": 6200},
            status=status,
            decided_by_email=reviewer_email,
            decision_comment=comment,
            decided_at=now,
            replay_status_code=200 if status == "approved" else None,
            replay_response_body='{"ok":true}' if status == "approved" else None,
            expires_at=now + timedelta(hours=1),
            created_at=now,
        )


@pytest.mark.anyio
async def test_approve_usecase_normalizes_reviewer_and_trims_comment() -> None:
    repo = StubApprovalRepository()
    use_case = ApproveApprovalTicketUseCaseImpl(repo)

    res = await use_case.execute(
        ApproveTicketInput(
            tenant_id=uuid4(),
            ticket_id=uuid4(),
            reviewer_email="   ",
            comment="  Approved after CFO sign-off  ",
        )
    )

    assert isinstance(res, Success)
    assert repo.last_reviewer == "operator@foreman.local"
    assert repo.last_comment == "Approved after CFO sign-off"
    assert res.value.status == "approved"


@pytest.mark.anyio
async def test_approve_usecase_propagates_idempotent_conflict() -> None:
    repo = StubApprovalRepository(fail_already_decided=True)
    use_case = ApproveApprovalTicketUseCaseImpl(repo)

    res = await use_case.execute(
        ApproveTicketInput(
            tenant_id=uuid4(),
            ticket_id=uuid4(),
            reviewer_email="cfo@acme.co.uk",
            comment=None,
        )
    )

    assert isinstance(res, Failure)
    assert res.error.code == "APPROVAL_ALREADY_DECIDED"


@pytest.mark.anyio
async def test_reject_usecase_records_rejection() -> None:
    repo = StubApprovalRepository()
    use_case = RejectApprovalTicketUseCaseImpl(repo)

    res = await use_case.execute(
        RejectTicketInput(
            tenant_id=uuid4(),
            ticket_id=uuid4(),
            reviewer_email="secops@acme.co.uk",
            comment="Unrecognized recipient account",
        )
    )

    assert isinstance(res, Success)
    assert res.value.status == "rejected"
    assert repo.last_reviewer == "secops@acme.co.uk"
