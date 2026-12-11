package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
)

type AgentSpendTotals struct {
	DailySpentUSD   float64
	MonthlySpentUSD float64
}

type BudgetRepository interface {
	GetAgentSpendTotals(
		ctx context.Context,
		tenantID string,
		agentID string,
	) result.Result[AgentSpendTotals]
}
