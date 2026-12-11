import time

import asyncpg
import redis.asyncio as redis

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.health.domain.entities.system_health_entity import DependencyStatus
from foreman_cp.features.health.domain.errors.health_check_error import HealthCheckError
from foreman_cp.features.health.domain.repositories.health_repository import HealthRepository


class HealthRepositoryImpl(HealthRepository):
    def __init__(self, pg_pool: asyncpg.Pool, redis_client: redis.Redis) -> None:
        self._pg_pool = pg_pool
        self._redis_client = redis_client

    async def check_dependencies(self) -> Result[list[DependencyStatus]]:
        try:
            pg_status = await self._check_postgres()
            redis_status = await self._check_redis()
            return Success([pg_status, redis_status])
        except (OSError, RuntimeError) as exc:
            return Failure(HealthCheckError("Unexpected dependency check error", str(exc)))

    async def _check_postgres(self) -> DependencyStatus:
        start = time.perf_counter()
        try:
            async with self._pg_pool.acquire(timeout=2.0) as conn:
                await conn.fetchval("SELECT 1")
            latency_ms = int((time.perf_counter() - start) * 1000)
            return DependencyStatus(
                name="postgres",
                healthy=True,
                latency_ms=latency_ms,
                detail="connected",
            )
        except (asyncpg.PostgresError, OSError, TimeoutError) as exc:
            latency_ms = int((time.perf_counter() - start) * 1000)
            return DependencyStatus(
                name="postgres",
                healthy=False,
                latency_ms=latency_ms,
                detail=str(exc),
            )

    async def _check_redis(self) -> DependencyStatus:
        start = time.perf_counter()
        try:
            await self._redis_client.ping()
            latency_ms = int((time.perf_counter() - start) * 1000)
            return DependencyStatus(
                name="redis",
                healthy=True,
                latency_ms=latency_ms,
                detail="connected",
            )
        except (redis.RedisError, OSError, TimeoutError) as exc:
            latency_ms = int((time.perf_counter() - start) * 1000)
            return DependencyStatus(
                name="redis",
                healthy=False,
                latency_ms=latency_ms,
                detail=str(exc),
            )
