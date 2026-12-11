import logging
from decimal import Decimal
from uuid import UUID

import asyncpg
import redis.asyncio as redis

from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.budgets.domain.entities.budget_entities import (
    AgentBudgetSummaryEntity,
    TenantSpendOverviewEntity,
)
from foreman_cp.features.budgets.domain.errors.budget_errors import (
    BudgetAgentNotFoundError,
    BudgetStorageError,
)
from foreman_cp.features.budgets.domain.repositories.budget_repository import BudgetRepository

logger = logging.getLogger(__name__)


class BudgetRepositoryImpl(BudgetRepository):
    def __init__(self, pg_pool: asyncpg.Pool, redis_client: redis.Redis) -> None:
        self._pg_pool = pg_pool
        self._redis = redis_client

    async def get_spend_overview(self, tenant_id: UUID) -> Result[TenantSpendOverviewEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                rows = await conn.fetch(
                    """
                    SELECT
                        a.id AS agent_id,
                        a.name AS agent_name,
                        a.team_name,
                        a.status,
                        a.daily_budget_usd,
                        a.monthly_budget_usd,
                        COALESCE(SUM(CASE
                            WHEN ae.decision IN ('ALLOW', 'APPROVE')
                             AND ae.created_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
                            THEN ae.estimated_cost_usd ELSE 0 END), 0) AS daily_spent_usd,
                        COALESCE(SUM(CASE
                            WHEN ae.decision IN ('ALLOW', 'APPROVE')
                             AND ae.created_at >= date_trunc('month', now() AT TIME ZONE 'UTC')
                            THEN ae.estimated_cost_usd ELSE 0 END), 0) AS monthly_spent_usd,
                        COALESCE(COUNT(CASE
                            WHEN ae.decision IN ('ALLOW', 'APPROVE') THEN 1 END), 0)::int AS allowed_count,
                        COALESCE(COUNT(CASE
                            WHEN ae.decision = 'BLOCK' THEN 1 END), 0)::int AS blocked_count
                    FROM agents a
                    LEFT JOIN audit_events ae ON ae.agent_id = a.id
                    GROUP BY a.id, a.name, a.team_name, a.status,
                             a.daily_budget_usd, a.monthly_budget_usd, a.created_at
                    ORDER BY a.created_at DESC
                    """
                )

            summaries = [self._map_summary_row(row) for row in rows]
            total_daily = sum((s.daily_spent_usd for s in summaries), Decimal(0))
            total_monthly = sum((s.monthly_spent_usd for s in summaries), Decimal(0))
            total_daily_cap = sum(
                (s.daily_budget_usd for s in summaries if s.daily_budget_usd is not None),
                Decimal(0),
            )
            total_monthly_cap = sum(
                (s.monthly_budget_usd for s in summaries if s.monthly_budget_usd is not None),
                Decimal(0),
            )

            return Success(
                TenantSpendOverviewEntity(
                    tenant_id=tenant_id,
                    total_daily_spent_usd=total_daily,
                    total_monthly_spent_usd=total_monthly,
                    total_daily_cap_usd=total_daily_cap,
                    total_monthly_cap_usd=total_monthly_cap,
                    agents=summaries,
                )
            )
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(BudgetStorageError("Database error loading spend overview", str(exc)))

    async def update_agent_budget(
        self,
        tenant_id: UUID,
        agent_id: UUID,
        daily_budget_usd: Decimal | None,
        monthly_budget_usd: Decimal | None,
    ) -> Result[AgentBudgetSummaryEntity]:
        token_hash: str | None = None
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                updated = await conn.fetchrow(
                    """
                    UPDATE agents
                    SET daily_budget_usd = $1,
                        monthly_budget_usd = $2,
                        updated_at = now()
                    WHERE id = $3
                    RETURNING id, token_hash
                    """,
                    daily_budget_usd,
                    monthly_budget_usd,
                    agent_id,
                )
                if updated is None:
                    return Failure(BudgetAgentNotFoundError(str(agent_id)))

                token_hash = str(updated["token_hash"])

                row = await conn.fetchrow(
                    """
                    SELECT
                        a.id AS agent_id,
                        a.name AS agent_name,
                        a.team_name,
                        a.status,
                        a.daily_budget_usd,
                        a.monthly_budget_usd,
                        COALESCE(SUM(CASE
                            WHEN ae.decision IN ('ALLOW', 'APPROVE')
                             AND ae.created_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
                            THEN ae.estimated_cost_usd ELSE 0 END), 0) AS daily_spent_usd,
                        COALESCE(SUM(CASE
                            WHEN ae.decision IN ('ALLOW', 'APPROVE')
                             AND ae.created_at >= date_trunc('month', now() AT TIME ZONE 'UTC')
                            THEN ae.estimated_cost_usd ELSE 0 END), 0) AS monthly_spent_usd,
                        COALESCE(COUNT(CASE
                            WHEN ae.decision IN ('ALLOW', 'APPROVE') THEN 1 END), 0)::int AS allowed_count,
                        COALESCE(COUNT(CASE
                            WHEN ae.decision = 'BLOCK' THEN 1 END), 0)::int AS blocked_count
                    FROM agents a
                    LEFT JOIN audit_events ae ON ae.agent_id = a.id
                    WHERE a.id = $1
                    GROUP BY a.id, a.name, a.team_name, a.status,
                             a.daily_budget_usd, a.monthly_budget_usd
                    """,
                    agent_id,
                )
                if row is None:
                    return Failure(BudgetAgentNotFoundError(str(agent_id)))

            if token_hash:
                try:
                    await self._redis.delete(f"foreman:agent:token:{token_hash}")
                except (redis.RedisError, OSError) as exc:
                    logger.warning("Failed to evict agent cache after budget update: %s", exc)

            return Success(self._map_summary_row(row))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(BudgetStorageError("Database error updating agent budget", str(exc)))

    @staticmethod
    def _map_summary_row(row: asyncpg.Record) -> AgentBudgetSummaryEntity:
        daily_spent = Decimal(str(row["daily_spent_usd"]))
        monthly_spent = Decimal(str(row["monthly_spent_usd"]))
        daily_cap: Decimal | None = row["daily_budget_usd"]
        monthly_cap: Decimal | None = row["monthly_budget_usd"]

        daily_pct: float | None = None
        if daily_cap is not None and daily_cap > Decimal(0):
            daily_pct = round(float((daily_spent / daily_cap) * Decimal(100)), 2)

        monthly_pct: float | None = None
        if monthly_cap is not None and monthly_cap > Decimal(0):
            monthly_pct = round(float((monthly_spent / monthly_cap) * Decimal(100)), 2)

        return AgentBudgetSummaryEntity(
            agent_id=row["agent_id"],
            agent_name=row["agent_name"],
            team_name=row["team_name"],
            status=row["status"],
            daily_spent_usd=daily_spent,
            daily_budget_usd=daily_cap,
            daily_utilization_pct=daily_pct,
            monthly_spent_usd=monthly_spent,
            monthly_budget_usd=monthly_cap,
            monthly_utilization_pct=monthly_pct,
            allowed_requests_count=int(row["allowed_count"]),
            blocked_requests_count=int(row["blocked_count"]),
        )
