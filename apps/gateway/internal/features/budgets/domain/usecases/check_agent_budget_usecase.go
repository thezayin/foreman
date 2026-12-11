package usecases

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/budgets/domain/entities"
)

type CheckAgentBudgetUseCase interface {
	Execute(
		ctx context.Context,
		input entities.BudgetCheckInput,
	) result.Result[entities.BudgetCheckResult]
}
