import json
import logging
from uuid import UUID

import redis.asyncio as redis

from foreman_cp.features.agents.domain.entities.agent_entity import AgentStatus
from foreman_cp.features.agents.domain.repositories.agent_cache_repository import (
    AgentCacheRepository,
)

logger = logging.getLogger(__name__)


class RedisAgentCacheRepositoryImpl(AgentCacheRepository):
    def __init__(self, redis_client: redis.Redis) -> None:
        self._redis = redis_client

    async def notify_agent_status_changed(
        self,
        tenant_id: UUID,
        agent_id: UUID,
        token_hash: str,
        new_status: AgentStatus,
    ) -> None:
        cache_key = f"foreman:agent:token:{token_hash}"
        event_payload = json.dumps(
            {
                "event": "AGENT_STATUS_CHANGED",
                "tenant_id": str(tenant_id),
                "agent_id": str(agent_id),
                "token_hash": token_hash,
                "status": new_status,
            }
        )
        try:
            await self._redis.delete(cache_key)
            await self._redis.publish("foreman:agent:events", event_payload)
        except (redis.RedisError, OSError) as exc:
            logger.warning("Failed to publish agent cache invalidation: %s", exc)
