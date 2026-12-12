from foreman_cp.features.notifications.data.dtos.notification_dtos import (
    NotificationChannelResponseDto,
    NotificationTestResponseDto,
)
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationTestResultEntity,
)


class NotificationMapper:
    @staticmethod
    def to_channel_dto(
        entity: NotificationChannelEntity,
        *,
        include_secret: bool = False,
    ) -> NotificationChannelResponseDto:
        has_secret = bool(entity.signing_secret)
        preview: str | None = None
        if has_secret:
            suffix = entity.signing_secret[-4:] if len(entity.signing_secret) >= 4 else "****"
            preview = f"whsec_...{suffix}"

        return NotificationChannelResponseDto(
            id=str(entity.id),
            tenant_id=str(entity.tenant_id),
            name=entity.name,
            channel_type=entity.channel_type,
            webhook_url=entity.webhook_url,
            has_signing_secret=has_secret,
            signing_secret_preview=preview,
            signing_secret=entity.signing_secret if (include_secret and has_secret) else None,
            enabled=entity.enabled,
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
            updated_at=entity.updated_at.isoformat().replace("+00:00", "Z"),
        )

    @staticmethod
    def to_test_dto(entity: NotificationTestResultEntity) -> NotificationTestResponseDto:
        return NotificationTestResponseDto(
            channel_id=str(entity.channel_id),
            channel_name=entity.channel_name,
            channel_type=entity.channel_type,
            delivered=entity.delivered,
            upstream_status_code=entity.upstream_status_code,
            detail=entity.detail,
        )
