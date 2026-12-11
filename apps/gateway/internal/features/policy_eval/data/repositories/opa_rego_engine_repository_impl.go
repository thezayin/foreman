package repositories

import (
	"context"
	"fmt"
	"strings"

	"github.com/open-policy-agent/opa/v1/rego"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/policy_eval/domain/entities"
	policyerrors "foreman/gateway/internal/features/policy_eval/domain/errors"
	"foreman/gateway/internal/features/policy_eval/domain/repositories"
)

type OpaRegoEngineRepositoryImpl struct{}

func NewOpaRegoEngineRepositoryImpl() repositories.PolicyEngineRepository {
	return &OpaRegoEngineRepositoryImpl{}
}

func (r *OpaRegoEngineRepositoryImpl) EvaluateModule(
	ctx context.Context,
	module entities.ActivePolicyModule,
	input entities.PolicyEvaluationInput,
) result.Result[entities.PolicyDecisionEntity] {
	moduleFilename := fmt.Sprintf("policy_%s_v%d.rego", module.PolicyID, module.VersionNum)
	engine := rego.New(
		rego.Query("data.foreman.policy"),
		rego.Module(moduleFilename, module.CompiledRego),
		rego.Input(input.ToRegoInputMap()),
	)

	rs, err := engine.Eval(ctx)
	if err != nil {
		return result.Failure[entities.PolicyDecisionEntity](
			policyerrors.NewPolicyEvalEngineError("OPA evaluation failed for policy "+module.PolicyName, err),
		)
	}

	if len(rs) == 0 || len(rs[0].Expressions) == 0 {
		return result.Success(entities.PolicyDecisionEntity{
			Decision: "ALLOW",
			Reasons:  []string{},
		})
	}

	valMap, ok := rs[0].Expressions[0].Value.(map[string]any)
	if !ok {
		return result.Failure[entities.PolicyDecisionEntity](
			policyerrors.NewPolicyEvalEngineError("unexpected OPA output structure", nil),
		)
	}

	rawDecision := strings.ToUpper(fmt.Sprintf("%v", valMap["decision"]))
	decision := "ALLOW"
	switch rawDecision {
	case "BLOCK":
		decision = "BLOCK"
	case "HOLD":
		decision = "HOLD"
	}

	var reasons []string
	if rawReasons, hasReasons := valMap["matched_reasons"].([]any); hasReasons {
		for _, item := range rawReasons {
			if strVal, isStr := item.(string); isStr && strVal != "" {
				reasons = append(reasons, strVal)
			}
		}
	}

	policyIDCopy := module.PolicyID
	return result.Success(entities.PolicyDecisionEntity{
		Decision:        decision,
		Reasons:         reasons,
		MatchedPolicyID: &policyIDCopy,
	})
}
