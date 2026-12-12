from foreman_cp.core.errors.domain_error import DomainError


class UserValidationError(DomainError):
    def __init__(self, message: str) -> None:
        super().__init__(code="USER_VALIDATION_ERROR", message=message)


class UserNotFoundError(DomainError):
    def __init__(self, user_id: str) -> None:
        super().__init__(
            code="USER_NOT_FOUND",
            message=f"User '{user_id}' was not found for this tenant",
        )


class UserStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="USER_STORAGE_ERROR", message=message, cause=cause)
