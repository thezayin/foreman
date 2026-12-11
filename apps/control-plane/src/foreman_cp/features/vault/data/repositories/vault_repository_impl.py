from uuid import UUID

import asyncpg

from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.core.security.envelope_cipher import EncryptedEnvelope
from foreman_cp.features.vault.domain.entities.credential_entity import CredentialEntity
from foreman_cp.features.vault.domain.errors.vault_errors import (
    DuplicateCredentialError,
    VaultStorageError,
)
from foreman_cp.features.vault.domain.repositories.vault_repository import VaultRepository


class VaultRepositoryImpl(VaultRepository):
    def __init__(self, pg_pool: asyncpg.Pool) -> None:
        self._pg_pool = pg_pool

    async def save_credential(
        self,
        tenant_id: UUID,
        name: str,
        provider: str,
        upstream_base_url: str,
        auth_header_name: str,
        auth_scheme: str,
        envelope: EncryptedEnvelope,
    ) -> Result[CredentialEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    INSERT INTO credentials (
                        tenant_id, name, provider, encrypted_secret, wrapped_dek, iv,
                        key_version, upstream_base_url, auth_header_name, auth_scheme
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                    RETURNING id, tenant_id, name, provider, upstream_base_url,
                              auth_header_name, auth_scheme, key_version, created_at
                    """,
                    tenant_id,
                    name,
                    provider,
                    envelope.encrypted_secret,
                    envelope.wrapped_dek,
                    envelope.iv,
                    envelope.key_version,
                    upstream_base_url,
                    auth_header_name,
                    auth_scheme,
                )
            if row is None:
                return Failure(VaultStorageError("Insert returned no credential row"))
            return Success(self._map_row(row))
        except asyncpg.UniqueViolationError:
            return Failure(DuplicateCredentialError(name))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(VaultStorageError("Database error storing credential", str(exc)))

    async def list_credentials(self, tenant_id: UUID) -> Result[list[CredentialEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                rows = await conn.fetch(
                    """
                    SELECT id, tenant_id, name, provider, upstream_base_url,
                           auth_header_name, auth_scheme, key_version, created_at
                    FROM credentials
                    ORDER BY created_at DESC
                    """
                )
            return Success([self._map_row(row) for row in rows])
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(VaultStorageError("Database error listing credentials", str(exc)))

    @staticmethod
    def _map_row(row: asyncpg.Record) -> CredentialEntity:
        return CredentialEntity(
            id=row["id"],
            tenant_id=row["tenant_id"],
            name=row["name"],
            provider=row["provider"],
            upstream_base_url=row["upstream_base_url"],
            auth_header_name=row["auth_header_name"],
            auth_scheme=row["auth_scheme"],
            key_version=row["key_version"],
            created_at=row["created_at"],
        )
