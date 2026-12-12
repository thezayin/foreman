from abc import ABC, abstractmethod
from dataclasses import dataclass
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationChannelType,
    NotificationTestResultEntity,
)


@dataclass(frozen=True)
class CreateNotificationChannelInput:
    tenant_id: UUID
    name: str
    channel_type: NotificationChannelType
    webhook_url: str
    signing_secret: str | None = None
    enabled: bool = True


@dataclass(frozen=True)
class UpdateNotificationChannelInput:
    tenant_id: UUID
    channel_id: UUID
    name: str | None = None
    webhook_url: str | None = None
    signing_secret: str | None = None
    enabled: bool | None = None


class CreateNotificationChannelUseCase(ABC):
    @abstractmethod
    async def execute(
        self,
        command: CreateNotificationChannelInput,
    ) -> Result[NotificationChannelEntity]:
        raise NotImplementedError


class ListNotificationChannelsUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[list[NotificationChannelEntity]]:
        raise NotImplementedError


class UpdateNotificationChannelUseCase(ABC):
    @abstractmethod
    async def execute(
        self,
        command: UpdateNotificationChannelInput,
    ) -> Result[NotificationChannelEntity]:
        raise NotImplementedError


class DeleteNotificationChannelUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID, channel_id: UUID) -> Result[bool]:
        raise NotImplementedError


class TestNotificationChannelUseCase(ABC):
    @abstractmethod
    async def execute(
        self,
        tenant_id: UUID,
        channel_id: UUID,
    ) -> Result[NotificationTestResultEntity]:
        raise NotImplementedError
