from foreman_cp.core.errors.domain_error import DomainError


class HealthCheckError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="HEALTH_CHECK_FAILED", message=message, cause=cause)
