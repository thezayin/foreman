import secrets
from urllib.parse import urlparse
from uuid import UUID

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationTestResultEntity,
)
from foreman_cp.features.notifications.domain.errors.notification_errors import (
    NotificationValidationError,
)
from foreman_cp.features.notifications.domain.repositories.notification_cache_repository import (
    NotificationCacheRepository,
)
from foreman_cp.features.notifications.domain.repositories.notification_probe_repository import (
    NotificationProbeRepository,
)
from foreman_cp.features.notifications.domain.repositories.notification_repository import (
    NotificationRepository,
)
from foreman_cp.features.notifications.domain.usecases.notification_usecases import (
    CreateNotificationChannelInput,
    CreateNotificationChannelUseCase,
    DeleteNotificationChannelUseCase,
    ListNotificationChannelsUseCase,
    TestNotificationChannelUseCase,
    UpdateNotificationChannelInput,
    UpdateNotificationChannelUseCase,
)


def _validate_webhook_url(raw_url: str) -> str | None:
    cleaned = raw_url.strip()
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return "webhook_url must be a valid http:// or https:// URL"
    return None


async def _refresh_cache(
    repository: NotificationRepository,
    cache_repository: NotificationCacheRepository,
    tenant_id: UUID,
) -> None:
    listed = await repository.list_channels(tenant_id)
    if isinstance(listed, Success):
        await cache_repository.sync_tenant_channels(tenant_id, listed.value)


class CreateNotificationChannelUseCaseImpl(CreateNotificationChannelUseCase):
    def __init__(
        self,
        repository: NotificationRepository,
        cache_repository: NotificationCacheRepository,
    ) -> None:
        self._repository = repository
        self._cache = cache_repository

    async def execute(
        self,
        command: CreateNotificationChannelInput,
    ) -> Result[NotificationChannelEntity]:
        clean_name = command.name.strip()
        if not clean_name:
            return Failure(NotificationValidationError("Channel name must not be empty"))

        clean_url = command.webhook_url.strip()
        url_err = _validate_webhook_url(clean_url)
        if url_err is not None:
            return Failure(NotificationValidationError(url_err))

        resolved_secret = (command.signing_secret or "").strip()
        if command.channel_type == "hmac_webhook" and not resolved_secret:
            resolved_secret = f"whsec_{secrets.token_urlsafe(24)}"

        created = await self._repository.create_channel(
            tenant_id=command.tenant_id,
            name=clean_name,
            channel_type=command.channel_type,
            webhook_url=clean_url,
            signing_secret=resolved_secret,
            enabled=command.enabled,
        )
        if isinstance(created, Success):
            await _refresh_cache(self._repository, self._cache, command.tenant_id)
        return created


class ListNotificationChannelsUseCaseImpl(ListNotificationChannelsUseCase):
    def __init__(self, repository: NotificationRepository) -> None:
        self._repository = repository

    async def execute(self, tenant_id: UUID) -> Result[list[NotificationChannelEntity]]:
        return await self._repository.list_channels(tenant_id)


class UpdateNotificationChannelUseCaseImpl(UpdateNotificationChannelUseCase):
    def __init__(
        self,
        repository: NotificationRepository,
        cache_repository: NotificationCacheRepository,
    ) -> None:
        self._repository = repository
        self._cache = cache_repository

    async def execute(
        self,
        command: UpdateNotificationChannelInput,
    ) -> Result[NotificationChannelEntity]:
        clean_name = command.name.strip() if command.name is not None else None
        if clean_name is not None and not clean_name:
            return Failure(NotificationValidationError("Channel name must not be empty"))

        clean_url = command.webhook_url.strip() if command.webhook_url is not None else None
        if clean_url is not None:
            url_err = _validate_webhook_url(clean_url)
            if url_err is not None:
                return Failure(NotificationValidationError(url_err))

        clean_secret = (
            command.signing_secret.strip() if command.signing_secret is not None else None
        )

        updated = await self._repository.update_channel(
            tenant_id=command.tenant_id,
            channel_id=command.channel_id,
            name=clean_name,
            webhook_url=clean_url,
            signing_secret=clean_secret,
            enabled=command.enabled,
        )
        if isinstance(updated, Success):
            await _refresh_cache(self._repository, self._cache, command.tenant_id)
        return updated


class DeleteNotificationChannelUseCaseImpl(DeleteNotificationChannelUseCase):
    def __init__(
        self,
        repository: NotificationRepository,
        cache_repository: NotificationCacheRepository,
    ) -> None:
        self._repository = repository
        self._cache = cache_repository

    async def execute(self, tenant_id: UUID, channel_id: UUID) -> Result[bool]:
        deleted = await self._repository.delete_channel(tenant_id, channel_id)
        if isinstance(deleted, Success):
            await _refresh_cache(self._repository, self._cache, tenant_id)
        return deleted


class TestNotificationChannelUseCaseImpl(TestNotificationChannelUseCase):
    def __init__(
        self,
        repository: NotificationRepository,
        probe_repository: NotificationProbeRepository,
        dashboard_url: str,
    ) -> None:
        self._repository = repository
        self._probe = probe_repository
        self._dashboard_url = dashboard_url

    async def execute(
        self,
        tenant_id: UUID,
        channel_id: UUID,
    ) -> Result[NotificationTestResultEntity]:
        found = await self._repository.get_channel_by_id(tenant_id, channel_id)
        if isinstance(found, Failure):
            return found
        return await self._probe.send_test_hold_alert(found.value, self._dashboard_url)
