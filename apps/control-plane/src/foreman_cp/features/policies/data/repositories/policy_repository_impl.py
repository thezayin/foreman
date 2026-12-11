import json
from typing import Any
from uuid import UUID

import asyncpg

from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyEnforcementMode,
    PolicyEntity,
    PolicyVersionEntity,
)
from foreman_cp.features.policies.domain.errors.policy_errors import (
    PolicyNotFoundError,
    PolicyStorageError,
)
from foreman_cp.features.policies.domain.repositories.policy_repository import PolicyRepository


class PolicyRepositoryImpl(PolicyRepository):
    def __init__(self, pg_pool: asyncpg.Pool) -> None:
        self._pg_pool = pg_pool

    async def create_policy_with_initial_version(
        self,
        tenant_id: UUID,
        name: str,
        description: str | None,
        enforcement_mode: PolicyEnforcementMode,
        english_prompt: str,
        compiled_rego: str,
        test_cases: list[dict[str, Any]],
    ) -> Result[PolicyEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                policy_row = await conn.fetchrow(
                    """
                    INSERT INTO policies (tenant_id, name, description, enforcement_mode)
                    VALUES ($1, $2, $3, $4)
                    RETURNING id, tenant_id, name, description, active_version_id,
                              enforcement_mode, created_at, updated_at
                    """,
                    tenant_id,
                    name,
                    description,
                    enforcement_mode,
                )
                if policy_row is None:
                    return Failure(PolicyStorageError("Insert returned no policy row"))

                version_row = await conn.fetchrow(
                    """
                    INSERT INTO policy_versions (
                        policy_id, tenant_id, version_num, english_prompt,
                        compiled_rego, test_cases_json, status
                    )
                    VALUES ($1, $2, 1, $3, $4, $5::jsonb, 'draft')
                    RETURNING id, policy_id, tenant_id, version_num, english_prompt,
                              compiled_rego, test_cases_json, status, created_at
                    """,
                    policy_row["id"],
                    tenant_id,
                    english_prompt,
                    compiled_rego,
                    json.dumps(test_cases),
                )
                if version_row is None:
                    return Failure(PolicyStorageError("Insert returned no policy version row"))

            version_entity = self._map_version_row(version_row)
            return Success(self._map_policy_row(policy_row, version_entity))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(PolicyStorageError("Database error creating policy", str(exc)))

    async def list_policies(self, tenant_id: UUID) -> Result[list[PolicyEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                policy_rows = await conn.fetch(
                    """
                    SELECT id, tenant_id, name, description, active_version_id,
                           enforcement_mode, created_at, updated_at
                    FROM policies
                    ORDER BY created_at DESC
                    """
                )
                entities: list[PolicyEntity] = []
                for p_row in policy_rows:
                    v_row = await conn.fetchrow(
                        """
                        SELECT id, policy_id, tenant_id, version_num, english_prompt,
                               compiled_rego, test_cases_json, status, created_at
                        FROM policy_versions
                        WHERE policy_id = $1
                        ORDER BY version_num DESC
                        LIMIT 1
                        """,
                        p_row["id"],
                    )
                    latest_v = self._map_version_row(v_row) if v_row is not None else None
                    entities.append(self._map_policy_row(p_row, latest_v))
            return Success(entities)
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(PolicyStorageError("Database error listing policies", str(exc)))

    async def publish_version(
        self,
        tenant_id: UUID,
        policy_id: UUID,
        version_id: UUID,
    ) -> Result[PolicyEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                v_check = await conn.fetchrow(
                    """
                    SELECT id FROM policy_versions
                    WHERE id = $1 AND policy_id = $2
                    """,
                    version_id,
                    policy_id,
                )
                if v_check is None:
                    return Failure(PolicyNotFoundError(str(version_id)))

                await conn.execute(
                    """
                    UPDATE policy_versions
                    SET status = 'archived'
                    WHERE policy_id = $1 AND status = 'active'
                    """,
                    policy_id,
                )
                v_row = await conn.fetchrow(
                    """
                    UPDATE policy_versions
                    SET status = 'active'
                    WHERE id = $1
                    RETURNING id, policy_id, tenant_id, version_num, english_prompt,
                              compiled_rego, test_cases_json, status, created_at
                    """,
                    version_id,
                )
                p_row = await conn.fetchrow(
                    """
                    UPDATE policies
                    SET active_version_id = $1, updated_at = now()
                    WHERE id = $2
                    RETURNING id, tenant_id, name, description, active_version_id,
                              enforcement_mode, created_at, updated_at
                    """,
                    version_id,
                    policy_id,
                )
                if p_row is None or v_row is None:
                    return Failure(PolicyNotFoundError(str(policy_id)))

            return Success(self._map_policy_row(p_row, self._map_version_row(v_row)))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(PolicyStorageError("Database error publishing policy version", str(exc)))

    async def get_active_rego_bundles(
        self,
        tenant_id: UUID,
    ) -> Result[list[dict[str, Any]]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                rows = await conn.fetch(
                    """
                    SELECT p.id::text AS policy_id,
                           p.name AS policy_name,
                           p.enforcement_mode,
                           pv.id::text AS version_id,
                           pv.version_num,
                           pv.compiled_rego
                    FROM policies p
                    JOIN policy_versions pv ON pv.id = p.active_version_id
                    WHERE p.active_version_id IS NOT NULL
                    ORDER BY p.created_at ASC
                    """
                )
            bundles = [
                {
                    "policy_id": row["policy_id"],
                    "policy_name": row["policy_name"],
                    "enforcement_mode": row["enforcement_mode"],
                    "version_id": row["version_id"],
                    "version_num": row["version_num"],
                    "compiled_rego": row["compiled_rego"],
                }
                for row in rows
            ]
            return Success(bundles)
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(PolicyStorageError("Database error loading active bundles", str(exc)))

    async def get_version_by_id(
        self,
        tenant_id: UUID,
        version_id: UUID,
    ) -> Result[PolicyVersionEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    SELECT id, policy_id, tenant_id, version_num, english_prompt,
                           compiled_rego, test_cases_json, status, created_at
                    FROM policy_versions
                    WHERE id = $1
                    """,
                    version_id,
                )
            if row is None:
                return Failure(PolicyNotFoundError(str(version_id)))
            return Success(self._map_version_row(row))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(PolicyStorageError("Database error loading policy version", str(exc)))

    @staticmethod
    def _map_version_row(row: asyncpg.Record) -> PolicyVersionEntity:
        raw_tests = row["test_cases_json"]
        parsed_tests: list[dict[str, Any]] = []
        if isinstance(raw_tests, str):
            loaded = json.loads(raw_tests)
            if isinstance(loaded, list):
                parsed_tests = loaded
        elif isinstance(raw_tests, list):
            parsed_tests = raw_tests

        return PolicyVersionEntity(
            id=row["id"],
            policy_id=row["policy_id"],
            tenant_id=row["tenant_id"],
            version_num=row["version_num"],
            english_prompt=row["english_prompt"],
            compiled_rego=row["compiled_rego"],
            test_cases=parsed_tests,
            status=row["status"],
            created_at=row["created_at"],
        )

    @staticmethod
    def _map_policy_row(
        row: asyncpg.Record,
        latest_version: PolicyVersionEntity | None,
    ) -> PolicyEntity:
        return PolicyEntity(
            id=row["id"],
            tenant_id=row["tenant_id"],
            name=row["name"],
            description=row["description"],
            active_version_id=row["active_version_id"],
            enforcement_mode=row["enforcement_mode"],
            latest_version=latest_version,
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
