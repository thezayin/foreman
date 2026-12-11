package impl

import (
	"context"
	"fmt"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/budgets/domain/entities"
	"foreman/gateway/internal/features/budgets/domain/repositories"
	"foreman/gateway/internal/features/budgets/domain/services"
	"foreman/gateway/internal/features/budgets/domain/usecases"
)

type CheckAgentBudgetUseCaseImpl struct {
	repo      repositories.BudgetRepository
	estimator services.CostEstimator
}

func NewCheckAgentBudgetUseCaseImpl(
	repo repositories.BudgetRepository,
	estimator services.CostEstimator,
) usecases.CheckAgentBudgetUseCase {
	return &CheckAgentBudgetUseCaseImpl{
		repo:      repo,
		estimator: estimator,
	}
}

func (u *CheckAgentBudgetUseCaseImpl) Execute(
	ctx context.Context,
	input entities.BudgetCheckInput,
) result.Result[entities.BudgetCheckResult] {
	estCost := u.estimator.EstimateRequestCostUSD(
		input.Provider,
		input.ToolName,
		input.Path,
		input.RawBody,
	)

	if input.DailyBudgetUSD == nil && input.MonthlyBudgetUSD == nil {
		return result.Success(entities.BudgetCheckResult{
			Allowed:          true,
			EstimatedCostUSD: estCost,
		})
	}

	totalsRes := u.repo.GetAgentSpendTotals(ctx, input.TenantID, input.AgentID)
	if !totalsRes.IsSuccess {
		return result.Failure[entities.BudgetCheckResult](totalsRes.Err)
	}

	totals := totalsRes.Value
	const epsilon = 1e-9

	if input.DailyBudgetUSD != nil && (totals.DailySpentUSD+estCost) > (*input.DailyBudgetUSD+epsilon) {
		reason := fmt.Sprintf(
			"Daily budget cap exceeded: spent $%.4f + est $%.4f > daily limit $%.2f",
			totals.DailySpentUSD,
			estCost,
			*input.DailyBudgetUSD,
		)
		return result.Success(entities.BudgetCheckResult{
			Allowed:          false,
			EstimatedCostUSD: estCost,
			DailySpentUSD:    totals.DailySpentUSD,
			DailyLimitUSD:    input.DailyBudgetUSD,
			MonthlySpentUSD:  totals.MonthlySpentUSD,
			MonthlyLimitUSD:  input.MonthlyBudgetUSD,
			BlockReason:      reason,
		})
	}

	if input.MonthlyBudgetUSD != nil && (totals.MonthlySpentUSD+estCost) > (*input.MonthlyBudgetUSD+epsilon) {
		reason := fmt.Sprintf(
			"Monthly budget cap exceeded: spent $%.4f + est $%.4f > monthly limit $%.2f",
			totals.MonthlySpentUSD,
			estCost,
			*input.MonthlyBudgetUSD,
		)
		return result.Success(entities.BudgetCheckResult{
			Allowed:          false,
			EstimatedCostUSD: estCost,
			DailySpentUSD:    totals.DailySpentUSD,
			DailyLimitUSD:    input.DailyBudgetUSD,
			MonthlySpentUSD:  totals.MonthlySpentUSD,
			MonthlyLimitUSD:  input.MonthlyBudgetUSD,
			BlockReason:      reason,
		})
	}

	return result.Success(entities.BudgetCheckResult{
		Allowed:          true,
		EstimatedCostUSD: estCost,
		DailySpentUSD:    totals.DailySpentUSD,
		DailyLimitUSD:    input.DailyBudgetUSD,
		MonthlySpentUSD:  totals.MonthlySpentUSD,
		MonthlyLimitUSD:  input.MonthlyBudgetUSD,
	})
}
