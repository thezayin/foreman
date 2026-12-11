from foreman_cp.core.errors.domain_error import DomainError


class VaultValidationError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="VAULT_VALIDATION_ERROR", message=message, cause=cause)


class DuplicateCredentialError(DomainError):
    def __init__(self, name: str) -> None:
        super().__init__(
            code="DUPLICATE_CREDENTIAL",
            message=f"Credential '{name}' already exists for this tenant",
        )


class VaultStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="VAULT_STORAGE_ERROR", message=message, cause=cause)
