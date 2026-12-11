package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/policy_eval/domain/entities"
)

type PolicyBundleRepository interface {
	GetActivePolicies(
		ctx context.Context,
		tenantID string,
	) result.Result[[]entities.ActivePolicyModule]
}
