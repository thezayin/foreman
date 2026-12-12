from dataclasses import dataclass
from datetime import datetime
from typing import Literal
from uuid import UUID

NotificationChannelType = Literal["slack_webhook", "hmac_webhook"]


@dataclass(frozen=True)
class NotificationChannelEntity:
    id: UUID
    tenant_id: UUID
    name: str
    channel_type: NotificationChannelType
    webhook_url: str
    signing_secret: str
    enabled: bool
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class NotificationTestResultEntity:
    channel_id: UUID
    channel_name: str
    channel_type: NotificationChannelType
    delivered: bool
    upstream_status_code: int
    detail: str
