from pydantic import BaseModel, ConfigDict, Field

from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelType,
)


class CreateNotificationChannelRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    name: str = Field(min_length=1, max_length=120)
    channel_type: NotificationChannelType
    webhook_url: str = Field(min_length=8, max_length=1000)
    signing_secret: str | None = Field(default=None, max_length=256)
    enabled: bool = True


class UpdateNotificationChannelRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    name: str | None = Field(default=None, min_length=1, max_length=120)
    webhook_url: str | None = Field(default=None, min_length=8, max_length=1000)
    signing_secret: str | None = Field(default=None, max_length=256)
    enabled: bool | None = None


class NotificationChannelResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    tenant_id: str
    name: str
    channel_type: NotificationChannelType
    webhook_url: str
    has_signing_secret: bool
    signing_secret_preview: str | None = None
    signing_secret: str | None = None
    enabled: bool
    created_at: str
    updated_at: str


class NotificationTestResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    channel_id: str
    channel_name: str
    channel_type: NotificationChannelType
    delivered: bool
    upstream_status_code: int
    detail: str
