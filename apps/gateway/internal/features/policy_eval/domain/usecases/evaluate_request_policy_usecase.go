package usecases

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/policy_eval/domain/entities"
)

type EvaluateRequestPolicyUseCase interface {
	Execute(
		ctx context.Context,
		input entities.PolicyEvaluationInput,
	) result.Result[entities.PolicyDecisionEntity]
}
