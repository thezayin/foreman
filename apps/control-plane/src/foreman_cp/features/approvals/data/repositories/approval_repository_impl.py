import json
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

import asyncpg
import httpx

from foreman_cp.core.database.tenant_session import tenant_transaction
from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.core.security.envelope_cipher import EnvelopeCipher
from foreman_cp.features.approvals.domain.entities.approval_ticket_entity import (
    ApprovalStatus,
    ApprovalTicketEntity,
)
from foreman_cp.features.approvals.domain.errors.approval_errors import (
    ApprovalAlreadyDecidedError,
    ApprovalExpiredError,
    ApprovalNotFoundError,
    ApprovalReplayError,
    ApprovalStorageError,
)
from foreman_cp.features.approvals.domain.repositories.approval_repository import (
    ApprovalRepository,
)
from foreman_cp.features.approvals.domain.repositories.replay_forwarder_repository import (
    ReplayForwarderRepository,
)


class ApprovalRepositoryImpl(ApprovalRepository):
    def __init__(
        self,
        pg_pool: asyncpg.Pool,
        cipher: EnvelopeCipher,
        forwarder: ReplayForwarderRepository,
    ) -> None:
        self._pg_pool = pg_pool
        self._cipher = cipher
        self._forwarder = forwarder

    async def list_tickets(
        self,
        tenant_id: UUID,
        status_filter: ApprovalStatus | None = None,
    ) -> Result[list[ApprovalTicketEntity]]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                if status_filter is not None:
                    rows = await conn.fetch(
                        """
                        SELECT id, tenant_id, agent_id, policy_id, credential_id,
                               idempotency_key, target_system, tool_name, http_method,
                               request_path, raw_query, request_summary_json, status,
                               decided_by_email, decision_comment, decided_at,
                               replay_status_code, replay_response_body, expires_at, created_at
                        FROM approval_tickets
                        WHERE status = $1
                        ORDER BY created_at DESC
                        """,
                        status_filter,
                    )
                else:
                    rows = await conn.fetch(
                        """
                        SELECT id, tenant_id, agent_id, policy_id, credential_id,
                               idempotency_key, target_system, tool_name, http_method,
                               request_path, raw_query, request_summary_json, status,
                               decided_by_email, decision_comment, decided_at,
                               replay_status_code, replay_response_body, expires_at, created_at
                        FROM approval_tickets
                        ORDER BY created_at DESC
                        """
                    )
            return Success([self._map_row(row) for row in rows])
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(ApprovalStorageError("Database error listing approval tickets", str(exc)))

    async def approve_and_replay(
        self,
        tenant_id: UUID,
        ticket_id: UUID,
        reviewer_email: str,
        comment: str | None,
    ) -> Result[ApprovalTicketEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                ticket_row = await conn.fetchrow(
                    """
                    SELECT id, tenant_id, agent_id, policy_id, credential_id,
                           idempotency_key, target_system, tool_name, http_method,
                           request_path, raw_query, request_payload_enc,
                           request_summary_json, status, decided_by_email,
                           decision_comment, decided_at, replay_status_code,
                           replay_response_body, expires_at, created_at
                    FROM approval_tickets
                    WHERE id = $1
                    FOR UPDATE
                    """,
                    ticket_id,
                )
                if ticket_row is None:
                    return Failure(ApprovalNotFoundError(str(ticket_id)))

                current_status: str = ticket_row["status"]
                if current_status != "pending":
                    return Failure(ApprovalAlreadyDecidedError(str(ticket_id), current_status))

                expires_at: datetime = ticket_row["expires_at"]
                if expires_at <= datetime.now(UTC):
                    await conn.execute(
                        "UPDATE approval_tickets SET status = 'expired' WHERE id = $1",
                        ticket_id,
                    )
                    return Failure(ApprovalExpiredError(str(ticket_id)))

                cred_id: UUID | None = ticket_row["credential_id"]
                if cred_id is None:
                    return Failure(
                        ApprovalReplayError("Ticket has no bound credential for replay")
                    )

                cred_row = await conn.fetchrow(
                    """
                    SELECT upstream_base_url, auth_header_name, auth_scheme,
                           encrypted_secret, wrapped_dek, iv
                    FROM credentials
                    WHERE id = $1
                    """,
                    cred_id,
                )
                if cred_row is None:
                    return Failure(ApprovalReplayError("Bound vaulted credential no longer exists"))

                try:
                    raw_body = self._cipher.decrypt_packed_blob(
                        tenant_id,
                        bytes(ticket_row["request_payload_enc"]),
                    )
                    plaintext_secret = self._cipher.decrypt(
                        tenant_id,
                        bytes(cred_row["encrypted_secret"]),
                        bytes(cred_row["wrapped_dek"]),
                        bytes(cred_row["iv"]),
                    )
                except ValueError as exc:
                    return Failure(
                        ApprovalReplayError("Failed to decrypt ticket or credential", str(exc))
                    )

                try:
                    replay_resp = await self._forwarder.replay_request(
                        method=ticket_row["http_method"],
                        upstream_base_url=cred_row["upstream_base_url"],
                        request_path=ticket_row["request_path"],
                        raw_query=ticket_row["raw_query"],
                        auth_header_name=cred_row["auth_header_name"],
                        auth_scheme=cred_row["auth_scheme"],
                        plaintext_secret=plaintext_secret,
                        raw_body=raw_body,
                    )
                except httpx.HTTPError as exc:
                    return Failure(
                        ApprovalReplayError("Upstream replay request failed", str(exc))
                    )

                updated_row = await conn.fetchrow(
                    """
                    UPDATE approval_tickets
                    SET status = 'approved',
                        decided_by_email = $1,
                        decision_comment = $2,
                        decided_at = now(),
                        replay_status_code = $3,
                        replay_response_body = $4
                    WHERE id = $5
                    RETURNING id, tenant_id, agent_id, policy_id, credential_id,
                              idempotency_key, target_system, tool_name, http_method,
                              request_path, raw_query, request_summary_json, status,
                              decided_by_email, decision_comment, decided_at,
                              replay_status_code, replay_response_body, expires_at, created_at
                    """,
                    reviewer_email,
                    comment,
                    replay_resp.status_code,
                    replay_resp.body_text,
                    ticket_id,
                )
                if updated_row is None:
                    return Failure(ApprovalStorageError("Failed to update approved ticket row"))

                audit_payload = json.dumps(
                    {
                        "ticket_id": str(ticket_id),
                        "reviewer_email": reviewer_email,
                        "comment": comment,
                        "replay_status_code": replay_resp.status_code,
                    }
                )
                await conn.execute(
                    """
                    INSERT INTO audit_events (
                        tenant_id, agent_id, policy_id, target_system, tool_name,
                        decision, reason, payload_json
                    )
                    VALUES ($1, $2, $3, $4, $5, 'APPROVE', $6, $7::jsonb)
                    """,
                    tenant_id,
                    ticket_row["agent_id"],
                    ticket_row["policy_id"],
                    ticket_row["target_system"],
                    ticket_row["tool_name"],
                    f"Approved and replayed by {reviewer_email} (HTTP {replay_resp.status_code})",
                    audit_payload,
                )

            return Success(self._map_row(updated_row))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(ApprovalStorageError("Database error approving ticket", str(exc)))

    async def reject_ticket(
        self,
        tenant_id: UUID,
        ticket_id: UUID,
        reviewer_email: str,
        comment: str | None,
    ) -> Result[ApprovalTicketEntity]:
        try:
            async with tenant_transaction(self._pg_pool, tenant_id) as conn:
                ticket_row = await conn.fetchrow(
                    """
                    SELECT id, agent_id, policy_id, target_system, tool_name, status
                    FROM approval_tickets
                    WHERE id = $1
                    FOR UPDATE
                    """,
                    ticket_id,
                )
                if ticket_row is None:
                    return Failure(ApprovalNotFoundError(str(ticket_id)))

                current_status: str = ticket_row["status"]
                if current_status != "pending":
                    return Failure(ApprovalAlreadyDecidedError(str(ticket_id), current_status))

                updated_row = await conn.fetchrow(
                    """
                    UPDATE approval_tickets
                    SET status = 'rejected',
                        decided_by_email = $1,
                        decision_comment = $2,
                        decided_at = now()
                    WHERE id = $3
                    RETURNING id, tenant_id, agent_id, policy_id, credential_id,
                              idempotency_key, target_system, tool_name, http_method,
                              request_path, raw_query, request_summary_json, status,
                              decided_by_email, decision_comment, decided_at,
                              replay_status_code, replay_response_body, expires_at, created_at
                    """,
                    reviewer_email,
                    comment,
                    ticket_id,
                )
                if updated_row is None:
                    return Failure(ApprovalStorageError("Failed to update rejected ticket row"))

                audit_payload = json.dumps(
                    {
                        "ticket_id": str(ticket_id),
                        "reviewer_email": reviewer_email,
                        "comment": comment,
                    }
                )
                await conn.execute(
                    """
                    INSERT INTO audit_events (
                        tenant_id, agent_id, policy_id, target_system, tool_name,
                        decision, reason, payload_json
                    )
                    VALUES ($1, $2, $3, $4, $5, 'REJECT', $6, $7::jsonb)
                    """,
                    tenant_id,
                    ticket_row["agent_id"],
                    ticket_row["policy_id"],
                    ticket_row["target_system"],
                    ticket_row["tool_name"],
                    f"Rejected by {reviewer_email}",
                    audit_payload,
                )

            return Success(self._map_row(updated_row))
        except (asyncpg.PostgresError, OSError) as exc:
            return Failure(ApprovalStorageError("Database error rejecting ticket", str(exc)))

    @staticmethod
    def _map_row(row: asyncpg.Record) -> ApprovalTicketEntity:
        raw_summary = row["request_summary_json"]
        summary_dict: dict[str, Any] = {}
        if isinstance(raw_summary, str):
            loaded = json.loads(raw_summary)
            if isinstance(loaded, dict):
                summary_dict = loaded
        elif isinstance(raw_summary, dict):
            summary_dict = raw_summary

        return ApprovalTicketEntity(
            id=row["id"],
            tenant_id=row["tenant_id"],
            agent_id=row["agent_id"],
            policy_id=row["policy_id"],
            credential_id=row["credential_id"],
            idempotency_key=row["idempotency_key"],
            target_system=row["target_system"],
            tool_name=row["tool_name"],
            http_method=row["http_method"],
            request_path=row["request_path"],
            raw_query=row["raw_query"],
            summary=summary_dict,
            status=row["status"],
            decided_by_email=row["decided_by_email"],
            decision_comment=row["decision_comment"],
            decided_at=row["decided_at"],
            replay_status_code=row["replay_status_code"],
            replay_response_body=row["replay_response_body"],
            expires_at=row["expires_at"],
            created_at=row["created_at"],
        )
