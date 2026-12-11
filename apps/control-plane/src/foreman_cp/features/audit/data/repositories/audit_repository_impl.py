import json
from decimal import Decimal
from typing import Any
from uuid import UUID

import asyncpg

from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.audit.domain.entities.audit_entities import (
    AuditDecision,
    AuditEventEntity,
)
from foreman_cp.features.audit.domain.errors.audit_errors import AuditStorageError
from foreman_cp.features.audit.domain.repositories.audit_repository import AuditRepository


class AuditRepositoryImpl(AuditRepository):
    def __init__(self, pg_pool: asyncpg.Pool) -> None:
        self._pg_pool = pg_pool

    async def list_events(
        self,
        tenant_id: UUID,
        decision_filter: AuditDecision | None = None,
        limit: int = 100,
    ) -> Result[list[AuditEventEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                if decision_filter is not None:
                    rows = await conn.fetch(
                        """
                        SELECT ae.id, ae.tenant_id, ae.sequence_num, ae.agent_id,
                               COALESCE(a.name, 'system') AS agent_name,
                               ae.policy_id, ae.target_system, ae.tool_name,
                               ae.decision, ae.reason, ae.estimated_cost_usd,
                               ae.payload_json, ae.prev_hash, ae.event_hash, ae.created_at
                        FROM audit_events ae
                        LEFT JOIN agents a ON a.id = ae.agent_id
                        WHERE ae.decision = $1
                        ORDER BY ae.sequence_num DESC
                        LIMIT $2
                        """,
                        decision_filter,
                        limit,
                    )
                else:
                    rows = await conn.fetch(
                        """
                        SELECT ae.id, ae.tenant_id, ae.sequence_num, ae.agent_id,
                               COALESCE(a.name, 'system') AS agent_name,
                               ae.policy_id, ae.target_system, ae.tool_name,
                               ae.decision, ae.reason, ae.estimated_cost_usd,
                               ae.payload_json, ae.prev_hash, ae.event_hash, ae.created_at
                        FROM audit_events ae
                        LEFT JOIN agents a ON a.id = ae.agent_id
                        ORDER BY ae.sequence_num DESC
                        LIMIT $1
                        """,
                        limit,
                    )
            return Success([self._map_row(row) for row in rows])
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(AuditStorageError("Database error listing audit events", str(exc)))

    async def get_all_events_ordered(
        self,
        tenant_id: UUID,
    ) -> Result[list[AuditEventEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                rows = await conn.fetch(
                    """
                    SELECT ae.id, ae.tenant_id, ae.sequence_num, ae.agent_id,
                           COALESCE(a.name, 'system') AS agent_name,
                           ae.policy_id, ae.target_system, ae.tool_name,
                           ae.decision, ae.reason, ae.estimated_cost_usd,
                           ae.payload_json, ae.prev_hash, ae.event_hash, ae.created_at
                    FROM audit_events ae
                    LEFT JOIN agents a ON a.id = ae.agent_id
                    ORDER BY ae.sequence_num ASC
                    """
                )
            return Success([self._map_row(row) for row in rows])
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(AuditStorageError("Database error reading full audit chain", str(exc)))

    @staticmethod
    def _map_row(row: asyncpg.Record) -> AuditEventEntity:
        raw_payload = row["payload_json"]
        payload_dict: dict[str, Any] = {}
        if isinstance(raw_payload, str):
            loaded = json.loads(raw_payload)
            if isinstance(loaded, dict):
                payload_dict = loaded
        elif isinstance(raw_payload, dict):
            payload_dict = raw_payload

        return AuditEventEntity(
            id=row["id"],
            tenant_id=row["tenant_id"],
            sequence_num=int(row["sequence_num"]),
            agent_id=row["agent_id"],
            agent_name=str(row["agent_name"]),
            policy_id=row["policy_id"],
            target_system=str(row["target_system"]),
            tool_name=str(row["tool_name"]),
            decision=row["decision"],
            reason=row["reason"],
            estimated_cost_usd=Decimal(str(row["estimated_cost_usd"])),
            payload=payload_dict,
            prev_hash=str(row["prev_hash"]),
            event_hash=str(row["event_hash"]),
            created_at=row["created_at"],
        )
