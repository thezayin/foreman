from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationChannelType,
)


class NotificationRepository(ABC):
    @abstractmethod
    async def create_channel(
        self,
        tenant_id: UUID,
        name: str,
        channel_type: NotificationChannelType,
        webhook_url: str,
        signing_secret: str,
        enabled: bool,
    ) -> Result[NotificationChannelEntity]:
        raise NotImplementedError

    @abstractmethod
    async def list_channels(
        self,
        tenant_id: UUID,
    ) -> Result[list[NotificationChannelEntity]]:
        raise NotImplementedError

    @abstractmethod
    async def get_channel_by_id(
        self,
        tenant_id: UUID,
        channel_id: UUID,
    ) -> Result[NotificationChannelEntity]:
        raise NotImplementedError

    @abstractmethod
    async def update_channel(
        self,
        tenant_id: UUID,
        channel_id: UUID,
        name: str | None,
        webhook_url: str | None,
        signing_secret: str | None,
        enabled: bool | None,
    ) -> Result[NotificationChannelEntity]:
        raise NotImplementedError

    @abstractmethod
    async def delete_channel(
        self,
        tenant_id: UUID,
        channel_id: UUID,
    ) -> Result[bool]:
        raise NotImplementedError
