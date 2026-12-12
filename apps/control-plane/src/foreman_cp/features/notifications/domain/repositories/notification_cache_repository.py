from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
)


class NotificationCacheRepository(ABC):
    @abstractmethod
    async def sync_tenant_channels(
        self,
        tenant_id: UUID,
        channels: list[NotificationChannelEntity],
    ) -> None:
        raise NotImplementedError
