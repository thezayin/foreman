from uuid import UUID

import asyncpg

from foreman_cp.core.auth.principal import Role
from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.users.domain.entities.user_entities import (
    TenantUserEntity,
    UserAuthRecord,
)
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
        password_hash: str | None = None,
    ) -> Result[TenantUserEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    INSERT INTO users (
                      tenant_id, email, full_name, role, external_auth_id, password_hash
                    )
                    VALUES ($1, $2, $3, $4, $5, $6)
                    RETURNING id, tenant_id, email, full_name, role, external_auth_id, created_at
                    """,
                    tenant_id,
                    email,
                    full_name,
                    role,
                    external_auth_id,
                    password_hash,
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

    async def find_user_for_login(
        self,
        email: str,
        tenant_id: UUID | None = None,
    ) -> Result[UserAuthRecord | None]:
        try:
            async with self._pg_pool.acquire() as conn:
                row = await conn.fetchrow(
                    """
                    SELECT id, tenant_id, email, full_name, role, password_hash
                    FROM foreman_lookup_user_for_login($1, $2)
                    """,
                    email,
                    tenant_id,
                )
            if row is None:
                return Success(None)
            return Success(
                UserAuthRecord(
                    id=row["id"],
                    tenant_id=row["tenant_id"],
                    email=row["email"],
                    full_name=row["full_name"],
                    role=row["role"],
                    password_hash=row["password_hash"],
                )
            )
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(UserStorageError("Database error authenticating user", str(exc)))

    async def ensure_bootstrap_admin(
        self,
        tenant_id: UUID,
        email: str,
        full_name: str,
        password_hash: str,
    ) -> None:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                tenant_exists = await conn.fetchval(
                    "SELECT 1 FROM tenants WHERE id = $1",
                    tenant_id,
                )
                if not tenant_exists:
                    return
                await conn.execute(
                    """
                    INSERT INTO users (tenant_id, email, full_name, role, password_hash)
                    VALUES ($1, $2, $3, 'admin', $4)
                    ON CONFLICT (tenant_id, email) DO UPDATE
                    SET password_hash = COALESCE(users.password_hash, EXCLUDED.password_hash)
                    """,
                    tenant_id,
                    email.strip().lower(),
                    full_name,
                    password_hash,
                )
        except (asyncpg.PostgresError, OSError):
            return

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
