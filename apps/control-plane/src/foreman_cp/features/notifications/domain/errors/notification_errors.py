from foreman_cp.core.errors.domain_error import DomainError


class NotificationValidationError(DomainError):
    def __init__(self, message: str) -> None:
        super().__init__(code="NOTIFICATION_VALIDATION_ERROR", message=message)


class NotificationNotFoundError(DomainError):
    def __init__(self, channel_id: str) -> None:
        super().__init__(
            code="NOTIFICATION_CHANNEL_NOT_FOUND",
            message=f"Notification channel '{channel_id}' was not found for this tenant",
        )


class NotificationDeliveryError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="NOTIFICATION_DELIVERY_ERROR", message=message, cause=cause)


class NotificationStorageError(DomainError):
    def __init__(self, message: str, cause: str | None = None) -> None:
        super().__init__(code="NOTIFICATION_STORAGE_ERROR", message=message, cause=cause)
