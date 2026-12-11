package usecases

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/health/domain/entities"
)

type CheckSystemHealthUseCase interface {
	Execute(ctx context.Context) result.Result[entities.SystemHealthEntity]
}
