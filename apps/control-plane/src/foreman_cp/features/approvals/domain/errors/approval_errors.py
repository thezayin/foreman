from foreman_cp.core.errors.domain_error import DomainError


class ApprovalNotFoundError(DomainError):
    def __init__(self, ticket_id: str) -> None:
        super().__init__(
            code="APPROVAL_TICKET_NOT_FOUND",
            message=f"Approval ticket '{ticket_id}' was not found for this tenant",
        )


class ApprovalAlreadyDecidedError(DomainError):
    def __init__(self, ticket_id: str, current_status: str) -> None:
        super().__init__(
            code="APPROVAL_ALREADY_DECIDED",
            message=f"Approval ticket '{ticket_id}' is already in status '{current_status}'",
        )


class ApprovalExpiredError(DomainError):
    def __init__(self, ticket_id: str) -> None:
        super().__init__(
            code="APPROVAL_TICKET_EXPIRED",
            message=f"Approval ticket '{ticket_id}' has expired and cannot be replayed",
        )


class ApprovalReplayError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="APPROVAL_REPLAY_FAILED", message=message, cause=cause)


class ApprovalStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="APPROVAL_STORAGE_ERROR", message=message, cause=cause)
