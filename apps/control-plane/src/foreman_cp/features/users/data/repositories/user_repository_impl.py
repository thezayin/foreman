from uuid import UUID

import asyncpg

from foreman_cp.core.auth.principal import Role
from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.users.domain.entities.user_entities import TenantUserEntity
from foreman_cp.features.users.domain.errors.user_errors import (
    UserNotFoundError,
    UserStorageError,
    UserValidationError,
)
from foreman_cp.features.users.domain.repositories.user_repository import UserRepository


class UserRepositoryImpl(UserRepository):
    def __init__(self, pg_pool: asyncpg.Pool) -> None:
        self._pg_pool = pg_pool

    async def create_user(
        self,
        tenant_id: UUID,
        email: str,
        full_name: str,
        role: Role,
        external_auth_id: str | None,
    ) -> Result[TenantUserEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    INSERT INTO users (tenant_id, email, full_name, role, external_auth_id)
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING id, tenant_id, email, full_name, role, external_auth_id, created_at
                    """,
                    tenant_id,
                    email,
                    full_name,
                    role,
                    external_auth_id,
                )
            if row is None:
                return Failure(UserStorageError("Insert returned no user row"))
            return Success(self._map_row(row))
        except asyncpg.UniqueViolationError:
            return Failure(
                UserValidationError(f"User '{email}' already exists in this tenant")
            )
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(UserStorageError("Database error creating tenant user", str(exc)))

    async def list_users(self, tenant_id: UUID) -> Result[list[TenantUserEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                rows = await conn.fetch(
                    """
                    SELECT id, tenant_id, email, full_name, role, external_auth_id, created_at
                    FROM users
                    ORDER BY created_at ASC
                    """
                )
            return Success([self._map_row(r) for r in rows])
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(UserStorageError("Database error listing tenant users", str(exc)))

    async def update_user_role(
        self,
        tenant_id: UUID,
        user_id: UUID,
        role: Role,
    ) -> Result[TenantUserEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    UPDATE users
                    SET role = $1
                    WHERE id = $2
                    RETURNING id, tenant_id, email, full_name, role, external_auth_id, created_at
                    """,
                    role,
                    user_id,
                )
            if row is None:
                return Failure(UserNotFoundError(str(user_id)))
            return Success(self._map_row(row))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(UserStorageError("Database error updating user role", str(exc)))

    async def delete_user(self, tenant_id: UUID, user_id: UUID) -> Result[bool]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                deleted_id = await conn.fetchval(
                    """
                    DELETE FROM users
                    WHERE id = $1
                    RETURNING id
                    """,
                    user_id,
                )
            if deleted_id is None:
                return Failure(UserNotFoundError(str(user_id)))
            return Success(True)
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(UserStorageError("Database error deleting tenant user", str(exc)))

    @staticmethod
    def _map_row(row: asyncpg.Record) -> TenantUserEntity:
        return TenantUserEntity(
            id=row["id"],
            tenant_id=row["tenant_id"],
            email=row["email"],
            full_name=row["full_name"],
            role=row["role"],
            external_auth_id=row["external_auth_id"],
            created_at=row["created_at"],
        )
