from foreman_cp.core.errors.domain_error import DomainError


class AuditStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="AUDIT_STORAGE_ERROR", message=message, cause=cause)
