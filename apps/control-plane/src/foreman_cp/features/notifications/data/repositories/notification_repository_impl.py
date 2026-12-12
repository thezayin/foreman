from uuid import UUID

import asyncpg

from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.notifications.domain.entities.notification_entities import (
    NotificationChannelEntity,
    NotificationChannelType,
)
from foreman_cp.features.notifications.domain.errors.notification_errors import (
    NotificationNotFoundError,
    NotificationStorageError,
    NotificationValidationError,
)
from foreman_cp.features.notifications.domain.repositories.notification_repository import (
    NotificationRepository,
)


class NotificationRepositoryImpl(NotificationRepository):
    def __init__(self, pg_pool: asyncpg.Pool) -> None:
        self._pg_pool = pg_pool

    async def create_channel(
        self,
        tenant_id: UUID,
        name: str,
        channel_type: NotificationChannelType,
        webhook_url: str,
        signing_secret: str,
        enabled: bool,
    ) -> Result[NotificationChannelEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    INSERT INTO notification_channels (
                        tenant_id, name, channel_type, webhook_url, signing_secret, enabled
                    )
                    VALUES ($1, $2, $3, $4, $5, $6)
                    RETURNING id, tenant_id, name, channel_type, webhook_url,
                              signing_secret, enabled, created_at, updated_at
                    """,
                    tenant_id,
                    name,
                    channel_type,
                    webhook_url,
                    signing_secret,
                    enabled,
                )
            if row is None:
                return Failure(NotificationStorageError("Insert returned no channel row"))
            return Success(self._map_row(row))
        except asyncpg.UniqueViolationError:
            return Failure(
                NotificationValidationError(f"A notification channel named '{name}' already exists")
            )
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(
                NotificationStorageError("Database error creating notification channel", str(exc))
            )

    async def list_channels(
        self,
        tenant_id: UUID,
    ) -> Result[list[NotificationChannelEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                rows = await conn.fetch(
                    """
                    SELECT id, tenant_id, name, channel_type, webhook_url,
                           signing_secret, enabled, created_at, updated_at
                    FROM notification_channels
                    ORDER BY created_at DESC
                    """
                )
            return Success([self._map_row(r) for r in rows])
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(
                NotificationStorageError("Database error listing notification channels", str(exc))
            )

    async def get_channel_by_id(
        self,
        tenant_id: UUID,
        channel_id: UUID,
    ) -> Result[NotificationChannelEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    SELECT id, tenant_id, name, channel_type, webhook_url,
                           signing_secret, enabled, created_at, updated_at
                    FROM notification_channels
                    WHERE id = $1
                    """,
                    channel_id,
                )
            if row is None:
                return Failure(NotificationNotFoundError(str(channel_id)))
            return Success(self._map_row(row))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(
                NotificationStorageError("Database error loading notification channel", str(exc))
            )

    async def update_channel(
        self,
        tenant_id: UUID,
        channel_id: UUID,
        name: str | None,
        webhook_url: str | None,
        signing_secret: str | None,
        enabled: bool | None,
    ) -> Result[NotificationChannelEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    UPDATE notification_channels
                    SET name = COALESCE($1, name),
                        webhook_url = COALESCE($2, webhook_url),
                        signing_secret = COALESCE($3, signing_secret),
                        enabled = COALESCE($4, enabled),
                        updated_at = now()
                    WHERE id = $5
                    RETURNING id, tenant_id, name, channel_type, webhook_url,
                              signing_secret, enabled, created_at, updated_at
                    """,
                    name,
                    webhook_url,
                    signing_secret,
                    enabled,
                    channel_id,
                )
            if row is None:
                return Failure(NotificationNotFoundError(str(channel_id)))
            return Success(self._map_row(row))
        except asyncpg.UniqueViolationError:
            return Failure(
                NotificationValidationError("Another channel with that name already exists")
            )
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(
                NotificationStorageError("Database error updating notification channel", str(exc))
            )

    async def delete_channel(
        self,
        tenant_id: UUID,
        channel_id: UUID,
    ) -> Result[bool]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                deleted_id = await conn.fetchval(
                    """
                    DELETE FROM notification_channels
                    WHERE id = $1
                    RETURNING id
                    """,
                    channel_id,
                )
            if deleted_id is None:
                return Failure(NotificationNotFoundError(str(channel_id)))
            return Success(True)
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(
                NotificationStorageError("Database error deleting notification channel", str(exc))
            )

    @staticmethod
    def _map_row(row: asyncpg.Record) -> NotificationChannelEntity:
        return NotificationChannelEntity(
            id=row["id"],
            tenant_id=row["tenant_id"],
            name=row["name"],
            channel_type=row["channel_type"],
            webhook_url=row["webhook_url"],
            signing_secret=str(row["signing_secret"] or ""),
            enabled=bool(row["enabled"]),
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
