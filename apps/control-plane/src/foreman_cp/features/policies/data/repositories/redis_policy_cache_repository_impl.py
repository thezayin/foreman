import json
import logging
from typing import Any
from uuid import UUID

import redis.asyncio as redis

from foreman_cp.features.policies.domain.repositories.policy_cache_repository import (
    PolicyCacheRepository,
)

logger = logging.getLogger(__name__)


class RedisPolicyCacheRepositoryImpl(PolicyCacheRepository):
    def __init__(self, redis_client: redis.Redis) -> None:
        self._redis = redis_client

    async def publish_active_bundle(
        self,
        tenant_id: UUID,
        active_policies: list[dict[str, Any]],
    ) -> None:
        bundle_key = f"foreman:tenant:{tenant_id}:active_policies"
        serialized = json.dumps(active_policies)
        event_msg = json.dumps(
            {
                "event": "POLICY_BUNDLE_PUBLISHED",
                "tenant_id": str(tenant_id),
                "policy_count": len(active_policies),
            }
        )
        try:
            await self._redis.set(bundle_key, serialized)
            await self._redis.publish("foreman:policy:events", event_msg)
        except (redis.RedisError, OSError) as exc:
            logger.warning("Failed to publish active policy bundle to Redis: %s", exc)
