package repositories

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

	"foreman/gateway/internal/features/proxy/domain/entities"
	"foreman/gateway/internal/features/proxy/domain/repositories"
)

type AuditLogRepositoryImpl struct {
	pgPool *pgxpool.Pool
}

func NewAuditLogRepositoryImpl(pgPool *pgxpool.Pool) repositories.AuditLogRepository {
	return &AuditLogRepositoryImpl{pgPool: pgPool}
}

func (r *AuditLogRepositoryImpl) RecordEvent(
	ctx context.Context,
	record entities.AuditRecordEntity,
) error {
	tx, err := r.pgPool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SELECT set_config('app.current_tenant_id', $1, true)", record.TenantID); err != nil {
		return err
	}

	payload := record.PayloadJSON
	if payload == "" {
		payload = "{}"
	}

	_, err = tx.Exec(ctx, `
		INSERT INTO audit_events (
			tenant_id, agent_id, target_system, tool_name,
			decision, reason, estimated_cost_usd, payload_json
		)
		VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8::jsonb)
	`,
		record.TenantID,
		record.AgentID,
		record.TargetSystem,
		record.ToolName,
		record.Decision,
		record.Reason,
		record.EstimatedCostUSD,
		payload,
	)
	if err != nil {
		return err
	}

	_, _ = tx.Exec(ctx, "UPDATE agents SET last_seen_at = now() WHERE id = $1::uuid", record.AgentID)

	return tx.Commit(ctx)
}
