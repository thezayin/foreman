package repositories

import (
	"context"
	"encoding/json"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	coreerrors "foreman/gateway/internal/core/errors"
	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/proxy/data/dtos"
	"foreman/gateway/internal/features/proxy/domain/entities"
	proxyerrors "foreman/gateway/internal/features/proxy/domain/errors"
	"foreman/gateway/internal/features/proxy/domain/repositories"
)

type AgentAuthRepositoryImpl struct {
	pgPool      *pgxpool.Pool
	redisClient *redis.Client
}

func NewAgentAuthRepositoryImpl(
	pgPool *pgxpool.Pool,
	redisClient *redis.Client,
) repositories.AgentAuthRepository {
	return &AgentAuthRepositoryImpl{
		pgPool:      pgPool,
		redisClient: redisClient,
	}
}

func (r *AgentAuthRepositoryImpl) FindByTokenHash(
	ctx context.Context,
	tokenHash string,
) result.Result[entities.AuthenticatedAgentEntity] {
	cacheKey := "foreman:agent:token:" + tokenHash

	if cachedRaw, err := r.redisClient.Get(ctx, cacheKey).Result(); err == nil && cachedRaw != "" {
		var dto dtos.CachedAgentDto
		if unmarshalErr := json.Unmarshal([]byte(cachedRaw), &dto); unmarshalErr == nil {
			return result.Success(entities.AuthenticatedAgentEntity{
				ID:                  dto.ID,
				TenantID:            dto.TenantID,
				Name:                dto.Name,
				TeamName:            dto.TeamName,
				DefaultCredentialID: dto.DefaultCredentialID,
				DailyBudgetUSD:      dto.DailyBudgetUSD,
				MonthlyBudgetUSD:    dto.MonthlyBudgetUSD,
				Status:              dto.Status,
			})
		}
	}

	var dto dtos.CachedAgentDto
	err := r.pgPool.QueryRow(ctx, `
		SELECT id::text, tenant_id::text, name, team_name,
		       default_credential_id::text, daily_budget_usd::float8,
		       monthly_budget_usd::float8, status
		FROM resolve_agent_by_token_hash($1)
	`, tokenHash).Scan(
		&dto.ID,
		&dto.TenantID,
		&dto.Name,
		&dto.TeamName,
		&dto.DefaultCredentialID,
		&dto.DailyBudgetUSD,
		&dto.MonthlyBudgetUSD,
		&dto.Status,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return result.Failure[entities.AuthenticatedAgentEntity](
				proxyerrors.NewUnauthorizedAgentError("Invalid or unknown Foreman agent token"),
			)
		}
		return result.Failure[entities.AuthenticatedAgentEntity](
			coreerrors.NewDomainError("AUTH_LOOKUP_FAILED", "Failed to look up agent token", err),
		)
	}

	if encoded, marshalErr := json.Marshal(dto); marshalErr == nil {
		_ = r.redisClient.Set(ctx, cacheKey, encoded, 60*time.Second).Err()
	}

	return result.Success(entities.AuthenticatedAgentEntity{
		ID:                  dto.ID,
		TenantID:            dto.TenantID,
		Name:                dto.Name,
		TeamName:            dto.TeamName,
		DefaultCredentialID: dto.DefaultCredentialID,
		DailyBudgetUSD:      dto.DailyBudgetUSD,
		MonthlyBudgetUSD:    dto.MonthlyBudgetUSD,
		Status:              dto.Status,
	})
}
