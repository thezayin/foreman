package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/health/domain/entities"
)

type HealthRepository interface {
	CheckDependencies(ctx context.Context) result.Result[[]entities.DependencyStatus]
}
