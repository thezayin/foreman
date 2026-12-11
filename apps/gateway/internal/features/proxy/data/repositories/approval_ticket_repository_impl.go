package repositories

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

	coreerrors "foreman/gateway/internal/core/errors"
	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/core/security"
	"foreman/gateway/internal/features/proxy/domain/entities"
	"foreman/gateway/internal/features/proxy/domain/repositories"
)

type ApprovalTicketRepositoryImpl struct {
	pgPool *pgxpool.Pool
	cipher security.EnvelopeCipher
}

func NewApprovalTicketRepositoryImpl(
	pgPool *pgxpool.Pool,
	cipher security.EnvelopeCipher,
) repositories.ApprovalTicketRepository {
	return &ApprovalTicketRepositoryImpl{
		pgPool: pgPool,
		cipher: cipher,
	}
}

func (r *ApprovalTicketRepositoryImpl) CreatePendingTicket(
	ctx context.Context,
	ticket entities.CreateApprovalTicketInput,
) result.Result[string] {
	rawPayload := ticket.RawRequestPayload
	if rawPayload == "" {
		rawPayload = "{}"
	}

	encryptedSecret, wrappedDEK, iv, err := r.cipher.Encrypt(ticket.TenantID, rawPayload)
	if err != nil {
		return result.Failure[string](
			coreerrors.NewDomainError("TICKET_ENCRYPT_FAILED", "Failed to encrypt held request payload", err),
		)
	}

	envelopeBlob := append(append(iv, wrappedDEK...), encryptedSecret...)

	tx, err := r.pgPool.Begin(ctx)
	if err != nil {
		return result.Failure[string](
			coreerrors.NewDomainError("TICKET_DB_ERROR", "Failed to start approval ticket transaction", err),
		)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SELECT set_config('app.current_tenant_id', $1, true)", ticket.TenantID); err != nil {
		return result.Failure[string](
			coreerrors.NewDomainError("TICKET_DB_ERROR", "Failed to set tenant context for ticket", err),
		)
	}

	summary := ticket.SummaryJSON
	if summary == "" {
		summary = "{}"
	}

	method := ticket.HTTPMethod
	if method == "" {
		method = "POST"
	}

	reqPath := ticket.RequestPath
	if reqPath == "" {
		reqPath = "/"
	}

	var ticketID string
	err = tx.QueryRow(ctx, `
		INSERT INTO approval_tickets (
			tenant_id, agent_id, policy_id, credential_id, idempotency_key,
			target_system, tool_name, http_method, request_path, raw_query,
			request_payload_enc, request_summary_json, status, expires_at
		)
		VALUES (
			$1::uuid, $2::uuid, NULLIF($3, '')::uuid, NULLIF($4, '')::uuid, $5,
			$6, $7, $8, $9, $10,
			$11, $12::jsonb, 'pending', now() + interval '1 hour'
		)
		ON CONFLICT (tenant_id, idempotency_key)
		DO UPDATE SET request_summary_json = EXCLUDED.request_summary_json
		RETURNING id::text
	`,
		ticket.TenantID,
		ticket.AgentID,
		derefString(ticket.PolicyID),
		ticket.CredentialID,
		ticket.IdempotencyKey,
		ticket.TargetSystem,
		ticket.ToolName,
		method,
		reqPath,
		ticket.RawQuery,
		envelopeBlob,
		summary,
	).Scan(&ticketID)
	if err != nil {
		return result.Failure[string](
			coreerrors.NewDomainError("TICKET_DB_ERROR", "Failed to insert approval ticket", err),
		)
	}

	if err := tx.Commit(ctx); err != nil {
		return result.Failure[string](
			coreerrors.NewDomainError("TICKET_DB_ERROR", "Failed to commit approval ticket", err),
		)
	}

	return result.Success(ticketID)
}

func derefString(ptr *string) string {
	if ptr == nil {
		return ""
	}
	return *ptr
}
