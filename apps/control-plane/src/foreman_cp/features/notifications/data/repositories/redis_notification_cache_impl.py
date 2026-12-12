import json
import logging
from uuid import UUID

import redis.asyncio as redis

from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
)
from foreman_cp.features.notifications.domain.repositories.notification_cache_repository import (
    NotificationCacheRepository,
)

logger = logging.getLogger(__name__)


class RedisNotificationCacheRepositoryImpl(NotificationCacheRepository):
    def __init__(self, redis_client: redis.Redis) -> None:
        self._redis = redis_client

    async def sync_tenant_channels(
        self,
        tenant_id: UUID,
        channels: list[NotificationChannelEntity],
    ) -> None:
        cache_key = f"foreman:tenant:{tenant_id}:notification_channels"
        serialized = json.dumps(
            [
                {
                    "id": str(ch.id),
                    "tenant_id": str(ch.tenant_id),
                    "name": ch.name,
                    "channel_type": ch.channel_type,
                    "webhook_url": ch.webhook_url,
                    "signing_secret": ch.signing_secret,
                    "enabled": ch.enabled,
                }
                for ch in channels
            ]
        )
        event_msg = json.dumps(
            {
                "event": "NOTIFICATION_CHANNELS_UPDATED",
                "tenant_id": str(tenant_id),
                "channel_count": len(channels),
            }
        )
        try:
            await self._redis.set(cache_key, serialized)
            await self._redis.publish("foreman:notification:events", event_msg)
        except (redis.RedisError, OSError) as exc:
            logger.warning("Failed to sync notification channels to Redis: %s", exc)
