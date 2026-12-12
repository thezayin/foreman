import json
from datetime import UTC, datetime
from uuid import UUID, uuid4

import httpx
import pytest

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.notifications.data.repositories.httpx_notification_probe_impl import (
    HttpxNotificationProbeRepositoryImpl,
    compute_hmac_signature,
)
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationChannelType,
)
from foreman_cp.features.notifications.domain.errors.notification_errors import (
    NotificationNotFoundError,
)
from foreman_cp.features.notifications.domain.repositories.notification_cache_repository import (
    NotificationCacheRepository,
)
from foreman_cp.features.notifications.domain.repositories.notification_repository import (
    NotificationRepository,
)
from foreman_cp.features.notifications.domain.usecases.impl.notification_usecases_impl import (
    CreateNotificationChannelUseCaseImpl,
)
from foreman_cp.features.notifications.domain.usecases.notification_usecases import (
    CreateNotificationChannelInput,
)


class InMemoryNotificationRepository(NotificationRepository):
    def __init__(self) -> None:
        self.items: dict[UUID, NotificationChannelEntity] = {}

    async def create_channel(
        self,
        tenant_id: UUID,
        name: str,
        channel_type: NotificationChannelType,
        webhook_url: str,
        signing_secret: str,
        enabled: bool,
    ) -> Result[NotificationChannelEntity]:
        now = datetime.now(UTC)
        entity = NotificationChannelEntity(
            id=uuid4(),
            tenant_id=tenant_id,
            name=name,
            channel_type=channel_type,
            webhook_url=webhook_url,
            signing_secret=signing_secret,
            enabled=enabled,
            created_at=now,
            updated_at=now,
        )
        self.items[entity.id] = entity
        return Success(entity)

    async def list_channels(self, tenant_id: UUID) -> Result[list[NotificationChannelEntity]]:
        return Success([c for c in self.items.values() if c.tenant_id == tenant_id])

    async def get_channel_by_id(
        self,
        tenant_id: UUID,
        channel_id: UUID,
    ) -> Result[NotificationChannelEntity]:
        found = self.items.get(channel_id)
        if found is None or found.tenant_id != tenant_id:
            return Failure(NotificationNotFoundError(str(channel_id)))
        return Success(found)

    async def update_channel(
        self,
        tenant_id: UUID,
        channel_id: UUID,
        name: str | None,
        webhook_url: str | None,
        signing_secret: str | None,
        enabled: bool | None,
    ) -> Result[NotificationChannelEntity]:
        found = self.items.get(channel_id)
        if found is None or found.tenant_id != tenant_id:
            return Failure(NotificationNotFoundError(str(channel_id)))
        updated = NotificationChannelEntity(
            id=found.id,
            tenant_id=found.tenant_id,
            name=name if name is not None else found.name,
            channel_type=found.channel_type,
            webhook_url=webhook_url if webhook_url is not None else found.webhook_url,
            signing_secret=signing_secret if signing_secret is not None else found.signing_secret,
            enabled=enabled if enabled is not None else found.enabled,
            created_at=found.created_at,
            updated_at=datetime.now(UTC),
        )
        self.items[channel_id] = updated
        return Success(updated)

    async def delete_channel(self, tenant_id: UUID, channel_id: UUID) -> Result[bool]:
        found = self.items.get(channel_id)
        if found is None or found.tenant_id != tenant_id:
            return Failure(NotificationNotFoundError(str(channel_id)))
        del self.items[channel_id]
        return Success(True)


class SpyNotificationCacheRepository(NotificationCacheRepository):
    def __init__(self) -> None:
        self.synced_counts: list[int] = []

    async def sync_tenant_channels(
        self,
        tenant_id: UUID,
        channels: list[NotificationChannelEntity],
    ) -> None:
        self.synced_counts.append(len(channels))


@pytest.mark.anyio
async def test_create_hmac_channel_autogenerates_secret_and_syncs_cache() -> None:
    repo = InMemoryNotificationRepository()
    cache = SpyNotificationCacheRepository()
    uc = CreateNotificationChannelUseCaseImpl(repo, cache)

    res = await uc.execute(
        CreateNotificationChannelInput(
            tenant_id=uuid4(),
            name="Ops Pager Webhook",
            channel_type="hmac_webhook",
            webhook_url="https://hooks.example.com/foreman",
        )
    )

    assert isinstance(res, Success)
    assert res.value.signing_secret.startswith("whsec_")
    assert cache.synced_counts == [1]


@pytest.mark.anyio
async def test_create_channel_rejects_invalid_url() -> None:
    repo = InMemoryNotificationRepository()
    cache = SpyNotificationCacheRepository()
    uc = CreateNotificationChannelUseCaseImpl(repo, cache)

    res = await uc.execute(
        CreateNotificationChannelInput(
            tenant_id=uuid4(),
            name="Bad URL",
            channel_type="slack_webhook",
            webhook_url="ftp://invalid.local/hook",
        )
    )

    assert isinstance(res, Failure)
    assert res.error.code == "NOTIFICATION_VALIDATION_ERROR"


@pytest.mark.anyio
async def test_probe_repository_signs_hmac_test_payload() -> None:
    captured_sig = ""
    captured_ts = ""
    captured_body = b""

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal captured_sig, captured_ts, captured_body
        captured_sig = request.headers.get("X-Foreman-Signature", "")
        captured_ts = request.headers.get("X-Foreman-Timestamp", "")
        captured_body = request.content
        return httpx.Response(200, json={"received": True})

    now = datetime.now(UTC)
    channel = NotificationChannelEntity(
        id=uuid4(),
        tenant_id=uuid4(),
        name="Security SIEM",
        channel_type="hmac_webhook",
        webhook_url="https://siem.example.com/ingest",
        signing_secret="whsec_unit_test_secret",
        enabled=True,
        created_at=now,
        updated_at=now,
    )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        probe = HttpxNotificationProbeRepositoryImpl(http_client=client)
        res = await probe.send_test_hold_alert(channel, "http://localhost:3000")

    assert isinstance(res, Success)
    assert res.value.delivered is True
    assert captured_sig == compute_hmac_signature(
        "whsec_unit_test_secret",
        int(captured_ts),
        captured_body,
    )
    decoded = json.loads(captured_body.decode("utf-8"))
    assert decoded["event_type"] == "approval.hold.created"
    assert decoded["is_test"] is True
