package repositories

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"

	"foreman/gateway/internal/core/result"
	budgeterrors "foreman/gateway/internal/features/budgets/domain/errors"
	"foreman/gateway/internal/features/budgets/domain/repositories"
)

type BudgetRepositoryImpl struct {
	pgPool *pgxpool.Pool
}

func NewBudgetRepositoryImpl(pgPool *pgxpool.Pool) repositories.BudgetRepository {
	return &BudgetRepositoryImpl{pgPool: pgPool}
}

func (r *BudgetRepositoryImpl) GetAgentSpendTotals(
	ctx context.Context,
	tenantID string,
	agentID string,
) result.Result[repositories.AgentSpendTotals] {
	tx, err := r.pgPool.Begin(ctx)
	if err != nil {
		return result.Failure[repositories.AgentSpendTotals](
			budgeterrors.NewBudgetLedgerError("begin spend ledger transaction", err),
		)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SELECT set_config('app.current_tenant_id', $1, true)", tenantID); err != nil {
		return result.Failure[repositories.AgentSpendTotals](
			budgeterrors.NewBudgetLedgerError("set tenant session context for spend ledger", err),
		)
	}

	var totals repositories.AgentSpendTotals
	err = tx.QueryRow(ctx, `
		SELECT
			COALESCE(SUM(CASE
				WHEN created_at >= date_trunc('day', now() AT TIME ZONE 'UTC')
				THEN estimated_cost_usd ELSE 0 END), 0)::float8 AS daily_spent,
			COALESCE(SUM(CASE
				WHEN created_at >= date_trunc('month', now() AT TIME ZONE 'UTC')
				THEN estimated_cost_usd ELSE 0 END), 0)::float8 AS monthly_spent
		FROM audit_events
		WHERE agent_id = $1::uuid
		  AND decision IN ('ALLOW', 'APPROVE')
	`, agentID).Scan(&totals.DailySpentUSD, &totals.MonthlySpentUSD)
	if err != nil {
		return result.Failure[repositories.AgentSpendTotals](
			budgeterrors.NewBudgetLedgerError("query agent spend totals", err),
		)
	}

	if err := tx.Commit(ctx); err != nil {
		return result.Failure[repositories.AgentSpendTotals](
			budgeterrors.NewBudgetLedgerError("commit spend ledger transaction", err),
		)
	}

	return result.Success(totals)
}
