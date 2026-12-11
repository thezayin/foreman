package repositories

import (
	"context"
	"encoding/json"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/policy_eval/data/dtos"
	"foreman/gateway/internal/features/policy_eval/domain/entities"
	policyerrors "foreman/gateway/internal/features/policy_eval/domain/errors"
	"foreman/gateway/internal/features/policy_eval/domain/repositories"
)

type PolicyBundleRepositoryImpl struct {
	pgPool      *pgxpool.Pool
	redisClient *redis.Client
}

func NewPolicyBundleRepositoryImpl(
	pgPool *pgxpool.Pool,
	redisClient *redis.Client,
) repositories.PolicyBundleRepository {
	return &PolicyBundleRepositoryImpl{
		pgPool:      pgPool,
		redisClient: redisClient,
	}
}

func (r *PolicyBundleRepositoryImpl) GetActivePolicies(
	ctx context.Context,
	tenantID string,
) result.Result[[]entities.ActivePolicyModule] {
	bundleKey := "foreman:tenant:" + tenantID + ":active_policies"

	if cachedRaw, err := r.redisClient.Get(ctx, bundleKey).Result(); err == nil && cachedRaw != "" {
		var cachedDtos []dtos.ActivePolicyDto
		if unmarshalErr := json.Unmarshal([]byte(cachedRaw), &cachedDtos); unmarshalErr == nil {
			return result.Success(mapDtosToEntities(cachedDtos))
		}
	}

	tx, err := r.pgPool.Begin(ctx)
	if err != nil {
		return result.Failure[[]entities.ActivePolicyModule](
			policyerrors.NewPolicyEvalEngineError("begin policy bundle transaction", err),
		)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SELECT set_config('app.current_tenant_id', $1, true)", tenantID); err != nil {
		return result.Failure[[]entities.ActivePolicyModule](
			policyerrors.NewPolicyEvalEngineError("set tenant session context for policies", err),
		)
	}

	rows, err := tx.Query(ctx, `
		SELECT p.id::text AS policy_id,
		       p.name AS policy_name,
		       p.enforcement_mode,
		       pv.id::text AS version_id,
		       pv.version_num,
		       pv.compiled_rego
		FROM policies p
		JOIN policy_versions pv ON pv.id = p.active_version_id
		WHERE p.active_version_id IS NOT NULL
		ORDER BY p.created_at ASC
	`)
	if err != nil {
		return result.Failure[[]entities.ActivePolicyModule](
			policyerrors.NewPolicyEvalEngineError("query active policies", err),
		)
	}
	defer rows.Close()

	var loadedDtos []dtos.ActivePolicyDto
	for rows.Next() {
		var item dtos.ActivePolicyDto
		if scanErr := rows.Scan(
			&item.PolicyID,
			&item.PolicyName,
			&item.EnforcementMode,
			&item.VersionID,
			&item.VersionNum,
			&item.CompiledRego,
		); scanErr != nil {
			return result.Failure[[]entities.ActivePolicyModule](
				policyerrors.NewPolicyEvalEngineError("scan active policy row", scanErr),
			)
		}
		loadedDtos = append(loadedDtos, item)
	}

	if err := tx.Commit(ctx); err != nil {
		return result.Failure[[]entities.ActivePolicyModule](
			policyerrors.NewPolicyEvalEngineError("commit policy bundle transaction", err),
		)
	}

	if encoded, marshalErr := json.Marshal(loadedDtos); marshalErr == nil {
		_ = r.redisClient.Set(ctx, bundleKey, encoded, 5*time.Minute).Err()
	}

	return result.Success(mapDtosToEntities(loadedDtos))
}

func mapDtosToEntities(items []dtos.ActivePolicyDto) []entities.ActivePolicyModule {
	modules := make([]entities.ActivePolicyModule, 0, len(items))
	for _, item := range items {
		modules = append(modules, entities.ActivePolicyModule{
			PolicyID:        item.PolicyID,
			PolicyName:      item.PolicyName,
			EnforcementMode: item.EnforcementMode,
			VersionID:       item.VersionID,
			VersionNum:      item.VersionNum,
			CompiledRego:    item.CompiledRego,
		})
	}
	return modules
}
