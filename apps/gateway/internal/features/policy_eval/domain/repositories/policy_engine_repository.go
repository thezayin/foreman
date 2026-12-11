package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/policy_eval/domain/entities"
)

type PolicyEngineRepository interface {
	EvaluateModule(
		ctx context.Context,
		module entities.ActivePolicyModule,
		input entities.PolicyEvaluationInput,
	) result.Result[entities.PolicyDecisionEntity]
}
