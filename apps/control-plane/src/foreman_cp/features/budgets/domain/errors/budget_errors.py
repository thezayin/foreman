from foreman_cp.core.errors.domain_error import DomainError


class BudgetValidationError(DomainError):
    def __init__(self, message: str) -> None:
        super().__init__(code="BUDGET_VALIDATION_ERROR", message=message)


class BudgetAgentNotFoundError(DomainError):
    def __init__(self, agent_id: str) -> None:
        super().__init__(
            code="BUDGET_AGENT_NOT_FOUND",
            message=f"Agent '{agent_id}' was not found for this tenant",
        )


class BudgetStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="BUDGET_STORAGE_ERROR", message=message, cause=cause)
