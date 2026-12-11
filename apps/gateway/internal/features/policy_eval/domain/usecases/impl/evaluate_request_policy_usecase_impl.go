package impl

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/policy_eval/domain/entities"
	"foreman/gateway/internal/features/policy_eval/domain/repositories"
	"foreman/gateway/internal/features/policy_eval/domain/usecases"
)

type EvaluateRequestPolicyUseCaseImpl struct {
	bundleRepo repositories.PolicyBundleRepository
	engineRepo repositories.PolicyEngineRepository
}

func NewEvaluateRequestPolicyUseCaseImpl(
	bundleRepo repositories.PolicyBundleRepository,
	engineRepo repositories.PolicyEngineRepository,
) usecases.EvaluateRequestPolicyUseCase {
	return &EvaluateRequestPolicyUseCaseImpl{
		bundleRepo: bundleRepo,
		engineRepo: engineRepo,
	}
}

func (u *EvaluateRequestPolicyUseCaseImpl) Execute(
	ctx context.Context,
	input entities.PolicyEvaluationInput,
) result.Result[entities.PolicyDecisionEntity] {
	modulesRes := u.bundleRepo.GetActivePolicies(ctx, input.TenantID)
	if !modulesRes.IsSuccess {
		return result.Failure[entities.PolicyDecisionEntity](modulesRes.Err)
	}

	modules := modulesRes.Value
	if len(modules) == 0 {
		return result.Success(entities.PolicyDecisionEntity{
			Decision: "ALLOW",
			Reasons:  []string{},
		})
	}

	var blockReasons []string
	var blockPolicyID *string
	var holdReasons []string
	var holdPolicyID *string
	var auditOnlyNotes []string

	for _, mod := range modules {
		evalRes := u.engineRepo.EvaluateModule(ctx, mod, input)
		if !evalRes.IsSuccess {
			return result.Failure[entities.PolicyDecisionEntity](evalRes.Err)
		}

		decision := evalRes.Value
		if decision.Decision == "ALLOW" {
			continue
		}

		if mod.EnforcementMode == "audit_only" {
			for _, r := range decision.Reasons {
				auditOnlyNotes = append(auditOnlyNotes, "[AUDIT_ONLY:"+mod.PolicyName+"] "+r)
			}
			continue
		}

		policyIDCopy := mod.PolicyID
		if decision.Decision == "BLOCK" {
			if blockPolicyID == nil {
				blockPolicyID = &policyIDCopy
			}
			blockReasons = append(blockReasons, decision.Reasons...)
		} else if decision.Decision == "HOLD" {
			if holdPolicyID == nil {
				holdPolicyID = &policyIDCopy
			}
			holdReasons = append(holdReasons, decision.Reasons...)
		}
	}

	if len(blockReasons) > 0 {
		return result.Success(entities.PolicyDecisionEntity{
			Decision:        "BLOCK",
			Reasons:         blockReasons,
			MatchedPolicyID: blockPolicyID,
		})
	}

	if len(holdReasons) > 0 {
		return result.Success(entities.PolicyDecisionEntity{
			Decision:        "HOLD",
			Reasons:         holdReasons,
			MatchedPolicyID: holdPolicyID,
		})
	}

	return result.Success(entities.PolicyDecisionEntity{
		Decision: "ALLOW",
		Reasons:  auditOnlyNotes,
	})
}
