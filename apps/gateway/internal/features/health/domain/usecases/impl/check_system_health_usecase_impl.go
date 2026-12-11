package impl

import (
	"context"
	"time"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/health/domain/entities"
	"foreman/gateway/internal/features/health/domain/repositories"
	"foreman/gateway/internal/features/health/domain/usecases"
)

type CheckSystemHealthUseCaseImpl struct {
	repo   repositories.HealthRepository
	region string
}

func NewCheckSystemHealthUseCaseImpl(
	repo repositories.HealthRepository,
	region string,
) usecases.CheckSystemHealthUseCase {
	return &CheckSystemHealthUseCaseImpl{
		repo:   repo,
		region: region,
	}
}

func (u *CheckSystemHealthUseCaseImpl) Execute(ctx context.Context) result.Result[entities.SystemHealthEntity] {
	depsResult := u.repo.CheckDependencies(ctx)
	if !depsResult.IsSuccess {
		return result.Failure[entities.SystemHealthEntity](depsResult.Err)
	}

	overallStatus := "healthy"
	for _, dep := range depsResult.Value {
		if !dep.Healthy {
			overallStatus = "degraded"
			break
		}
	}

	entity := entities.SystemHealthEntity{
		Service:      "foreman-gateway",
		Status:       overallStatus,
		Region:       u.region,
		Dependencies: depsResult.Value,
		CheckedAt:    time.Now().UTC(),
	}

	return result.Success(entity)
}
