from decimal import Decimal
from uuid import UUID

import asyncpg

from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.agents.domain.entities.agent_entity import AgentEntity, AgentStatus
from foreman_cp.features.agents.domain.errors.agent_errors import (
    AgentNotFoundError,
    AgentStorageError,
    AgentValidationError,
)
from foreman_cp.features.agents.domain.repositories.agent_repository import AgentRepository


class AgentRepositoryImpl(AgentRepository):
    def __init__(self, pg_pool: asyncpg.Pool) -> None:
        self._pg_pool = pg_pool

    async def create_agent(
        self,
        tenant_id: UUID,
        name: str,
        team_name: str,
        description: str | None,
        token_hash: str,
        token_prefix: str,
        default_credential_id: UUID | None,
        daily_budget_usd: Decimal | None,
        monthly_budget_usd: Decimal | None,
    ) -> Result[AgentEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    INSERT INTO agents (
                        tenant_id, name, team_name, description, token_hash, token_prefix,
                        default_credential_id, daily_budget_usd, monthly_budget_usd
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                    RETURNING id, tenant_id, name, team_name, description, token_hash,
                              token_prefix, default_credential_id, daily_budget_usd,
                              monthly_budget_usd, status, last_seen_at, created_at, updated_at
                    """,
                    tenant_id,
                    name,
                    team_name,
                    description,
                    token_hash,
                    token_prefix,
                    default_credential_id,
                    daily_budget_usd,
                    monthly_budget_usd,
                )
            if row is None:
                return Failure(AgentStorageError("Insert returned no agent row"))
            return Success(self._map_row(row))
        except asyncpg.ForeignKeyViolationError:
            return Failure(
                AgentValidationError("Referenced default_credential_id does not exist")
            )
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(AgentStorageError("Database error creating agent", str(exc)))

    async def list_agents(self, tenant_id: UUID) -> Result[list[AgentEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                rows = await conn.fetch(
                    """
                    SELECT id, tenant_id, name, team_name, description, token_hash,
                           token_prefix, default_credential_id, daily_budget_usd,
                           monthly_budget_usd, status, last_seen_at, created_at, updated_at
                    FROM agents
                    ORDER BY created_at DESC
                    """
                )
            return Success([self._map_row(row) for row in rows])
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(AgentStorageError("Database error listing agents", str(exc)))

    async def update_status(
        self,
        tenant_id: UUID,
        agent_id: UUID,
        new_status: AgentStatus,
    ) -> Result[AgentEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                row = await conn.fetchrow(
                    """
                    UPDATE agents
                    SET status = $1, updated_at = now()
                    WHERE id = $2
                    RETURNING id, tenant_id, name, team_name, description, token_hash,
                              token_prefix, default_credential_id, daily_budget_usd,
                              monthly_budget_usd, status, last_seen_at, created_at, updated_at
                    """,
                    new_status,
                    agent_id,
                )
            if row is None:
                return Failure(AgentNotFoundError(str(agent_id)))
            return Success(self._map_row(row))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(AgentStorageError("Database error updating agent status", str(exc)))

    @staticmethod
    def _map_row(row: asyncpg.Record) -> AgentEntity:
        return AgentEntity(
            id=row["id"],
            tenant_id=row["tenant_id"],
            name=row["name"],
            team_name=row["team_name"],
            description=row["description"],
            token_hash=row["token_hash"],
            token_prefix=row["token_prefix"],
            default_credential_id=row["default_credential_id"],
            daily_budget_usd=row["daily_budget_usd"],
            monthly_budget_usd=row["monthly_budget_usd"],
            status=row["status"],
            last_seen_at=row["last_seen_at"],
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
