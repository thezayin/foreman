from foreman_cp.core.errors.domain_error import DomainError


class AgentValidationError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="AGENT_VALIDATION_ERROR", message=message, cause=cause)


class AgentNotFoundError(DomainError):
    def __init__(self, agent_id: str) -> None:
        super().__init__(
            code="AGENT_NOT_FOUND",
            message=f"Agent '{agent_id}' was not found for this tenant",
        )


class AgentStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="AGENT_STORAGE_ERROR", message=message, cause=cause)
