package impl_test

import (
	"context"
	"testing"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/budgets/domain/entities"
	"foreman/gateway/internal/features/budgets/domain/repositories"
	serviceimpl "foreman/gateway/internal/features/budgets/domain/services/impl"
	"foreman/gateway/internal/features/budgets/domain/usecases/impl"
)

type stubBudgetRepo struct {
	totals repositories.AgentSpendTotals
}

func (s *stubBudgetRepo) GetAgentSpendTotals(
	_ context.Context,
	_ string,
	_ string,
) result.Result[repositories.AgentSpendTotals] {
	return result.Success(s.totals)
}

func TestCheckAgentBudgetUseCaseImpl(t *testing.T) {
	ctx := context.Background()
	estimator := serviceimpl.NewDeterministicCostEstimatorImpl()

	t.Run("allows uncapped agent without querying spend totals", func(t *testing.T) {
		uc := impl.NewCheckAgentBudgetUseCaseImpl(&stubBudgetRepo{}, estimator)
		got := uc.Execute(ctx, entities.BudgetCheckInput{
			TenantID: "t-1",
			AgentID:  "a-1",
			Provider: "openai",
			RawBody:  []byte(`{"estimated_cost_usd": 0.04}`),
		})
		if !got.IsSuccess || !got.Value.Allowed {
			t.Fatalf("expected uncapped agent to be allowed, got %+v", got)
		}
		if got.Value.EstimatedCostUSD != 0.04 {
			t.Fatalf("expected estimated cost 0.04, got %f", got.Value.EstimatedCostUSD)
		}
	})

	t.Run("blocks when daily budget cap would be exceeded", func(t *testing.T) {
		dailyCap := 0.05
		uc := impl.NewCheckAgentBudgetUseCaseImpl(
			&stubBudgetRepo{totals: repositories.AgentSpendTotals{DailySpentUSD: 0.03, MonthlySpentUSD: 0.03}},
			estimator,
		)
		got := uc.Execute(ctx, entities.BudgetCheckInput{
			TenantID:       "t-1",
			AgentID:        "a-1",
			Provider:       "openai",
			RawBody:        []byte(`{"estimated_cost_usd": 0.03}`),
			DailyBudgetUSD: &dailyCap,
		})
		if !got.IsSuccess || got.Value.Allowed {
			t.Fatalf("expected daily cap block, got %+v", got)
		}
	})

	t.Run("blocks when monthly budget cap would be exceeded", func(t *testing.T) {
		monthlyCap := 1.00
		uc := impl.NewCheckAgentBudgetUseCaseImpl(
			&stubBudgetRepo{totals: repositories.AgentSpendTotals{DailySpentUSD: 0.10, MonthlySpentUSD: 0.95}},
			estimator,
		)
		got := uc.Execute(ctx, entities.BudgetCheckInput{
			TenantID:         "t-1",
			AgentID:          "a-1",
			Provider:         "openai",
			RawBody:          []byte(`{"estimated_cost_usd": 0.10}`),
			MonthlyBudgetUSD: &monthlyCap,
		})
		if !got.IsSuccess || got.Value.Allowed {
			t.Fatalf("expected monthly cap block, got %+v", got)
		}
	})
}
