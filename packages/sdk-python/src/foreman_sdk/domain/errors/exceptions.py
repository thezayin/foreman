import re
from typing import Any

_TICKET_ID_PATTERN = re.compile(r"ticket_id=([0-9a-fA-F-]{36})")


def extract_ticket_id(message: str) -> str | None:
    match = _TICKET_ID_PATTERN.search(message)
    return match.group(1) if match else None


class ForemanError(Exception):
    def __init__(
        self,
        code: str,
        message: str,
        status_code: int | None = None,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(f"[{code}] {message}")
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details or {}


class ForemanAuthError(ForemanError):
    def __init__(self, message: str, status_code: int = 401) -> None:
        super().__init__(code="UNAUTHORIZED_AGENT", message=message, status_code=status_code)


class ForemanAgentBlockedError(ForemanError):
    def __init__(self, message: str, status_code: int = 403) -> None:
        super().__init__(code="AGENT_BLOCKED", message=message, status_code=status_code)


class ForemanPolicyBlockedError(ForemanError):
    def __init__(self, message: str, status_code: int = 403) -> None:
        super().__init__(code="POLICY_VIOLATION", message=message, status_code=status_code)


class ForemanPolicyHoldError(ForemanError):
    def __init__(
        self,
        message: str,
        ticket_id: str | None = None,
        idempotency_key: str | None = None,
        status_code: int = 202,
    ) -> None:
        resolved_ticket_id = ticket_id or extract_ticket_id(message)
        super().__init__(
            code="POLICY_HOLD_REQUIRED",
            message=message,
            status_code=status_code,
            details={
                "ticket_id": resolved_ticket_id,
                "idempotency_key": idempotency_key,
            },
        )
        self.ticket_id = resolved_ticket_id
        self.idempotency_key = idempotency_key


class ForemanBudgetExceededError(ForemanError):
    def __init__(self, message: str, status_code: int = 429) -> None:
        super().__init__(code="BUDGET_EXCEEDED", message=message, status_code=status_code)


class ForemanUpstreamError(ForemanError):
    def __init__(self, code: str, message: str, status_code: int | None = None) -> None:
        super().__init__(code=code, message=message, status_code=status_code)
