from foreman_cp.core.errors.domain_error import DomainError


class PolicyValidationError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="POLICY_VALIDATION_ERROR", message=message, cause=cause)


class PolicyCompileError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="POLICY_COMPILE_ERROR", message=message, cause=cause)


class PolicyNotFoundError(DomainError):
    def __init__(self, identifier: str) -> None:
        super().__init__(
            code="POLICY_NOT_FOUND",
            message=f"Policy or version '{identifier}' was not found for this tenant",
        )


class PolicyStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="POLICY_STORAGE_ERROR", message=message, cause=cause)
