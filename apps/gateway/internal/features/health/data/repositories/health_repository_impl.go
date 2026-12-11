package repositories

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/health/domain/entities"
	healtherrors "foreman/gateway/internal/features/health/domain/errors"
	"foreman/gateway/internal/features/health/domain/repositories"
)

type HealthRepositoryImpl struct {
	pgPool      *pgxpool.Pool
	redisClient *redis.Client
}

func NewHealthRepositoryImpl(
	pgPool *pgxpool.Pool,
	redisClient *redis.Client,
) repositories.HealthRepository {
	return &HealthRepositoryImpl{
		pgPool:      pgPool,
		redisClient: redisClient,
	}
}

func (r *HealthRepositoryImpl) CheckDependencies(ctx context.Context) result.Result[[]entities.DependencyStatus] {
	if ctx.Err() != nil {
		return result.Failure[[]entities.DependencyStatus](
			healtherrors.NewHealthCheckError("request context cancelled", ctx.Err()),
		)
	}

	pgStatus := r.checkPostgres(ctx)
	redisStatus := r.checkRedis(ctx)

	return result.Success([]entities.DependencyStatus{pgStatus, redisStatus})
}

func (r *HealthRepositoryImpl) checkPostgres(ctx context.Context) entities.DependencyStatus {
	checkCtx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()

	start := time.Now()
	err := r.pgPool.Ping(checkCtx)
	latency := time.Since(start).Milliseconds()

	if err != nil {
		return entities.DependencyStatus{
			Name:      "postgres",
			Healthy:   false,
			LatencyMs: latency,
			Detail:    err.Error(),
		}
	}

	return entities.DependencyStatus{
		Name:      "postgres",
		Healthy:   true,
		LatencyMs: latency,
		Detail:    "connected",
	}
}

func (r *HealthRepositoryImpl) checkRedis(ctx context.Context) entities.DependencyStatus {
	checkCtx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()

	start := time.Now()
	err := r.redisClient.Ping(checkCtx).Err()
	latency := time.Since(start).Milliseconds()

	if err != nil {
		return entities.DependencyStatus{
			Name:      "redis",
			Healthy:   false,
			LatencyMs: latency,
			Detail:    err.Error(),
		}
	}

	return entities.DependencyStatus{
		Name:      "redis",
		Healthy:   true,
		LatencyMs: latency,
		Detail:    "connected",
	}
}
