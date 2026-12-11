package impl_test

import (
	"context"
	"errors"
	"testing"

	coreerrors "foreman/gateway/internal/core/errors"
	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/policy_eval/domain/entities"
	"foreman/gateway/internal/features/policy_eval/domain/usecases/impl"
)

type stubBundleRepo struct {
	res result.Result[[]entities.ActivePolicyModule]
}

func (s *stubBundleRepo) GetActivePolicies(
	_ context.Context,
	_ string,
) result.Result[[]entities.ActivePolicyModule] {
	return s.res
}

type stubEngineRepo struct {
	decisionsByPolicyID map[string]result.Result[entities.PolicyDecisionEntity]
}

func (s *stubEngineRepo) EvaluateModule(
	_ context.Context,
	module entities.ActivePolicyModule,
	_ entities.PolicyEvaluationInput,
) result.Result[entities.PolicyDecisionEntity] {
	if res, ok := s.decisionsByPolicyID[module.PolicyID]; ok {
		return res
	}
	return result.Success(entities.PolicyDecisionEntity{Decision: "ALLOW"})
}

func TestEvaluateRequestPolicyUseCaseImpl(t *testing.T) {
	ctx := context.Background()
	sampleInput := entities.PolicyEvaluationInput{
		TenantID:     "tenant-1",
		AgentID:      "agent-1",
		TargetSystem: "stripe",
		ToolName:     "create_payout",
	}

	t.Run("allows when tenant has no active policies", func(t *testing.T) {
		uc := impl.NewEvaluateRequestPolicyUseCaseImpl(
			&stubBundleRepo{res: result.Success([]entities.ActivePolicyModule{})},
			&stubEngineRepo{},
		)

		got := uc.Execute(ctx, sampleInput)
		if !got.IsSuccess {
			t.Fatalf("expected success, got error: %v", got.Err)
		}
		if got.Value.Decision != "ALLOW" {
			t.Fatalf("expected ALLOW, got %s", got.Value.Decision)
		}
	})

	t.Run("block takes precedence over hold across multiple enforce policies", func(t *testing.T) {
		bundles := []entities.ActivePolicyModule{
			{PolicyID: "pol-hold", PolicyName: "Hold High Value", EnforcementMode: "enforce"},
			{PolicyID: "pol-block", PolicyName: "Block Restricted", EnforcementMode: "enforce"},
		}
		engine := &stubEngineRepo{
			decisionsByPolicyID: map[string]result.Result[entities.PolicyDecisionEntity]{
				"pol-hold": result.Success(entities.PolicyDecisionEntity{
					Decision: "HOLD",
					Reasons:  []string{"Amount over 5000"},
				}),
				"pol-block": result.Success(entities.PolicyDecisionEntity{
					Decision: "BLOCK",
					Reasons:  []string{"Sanctioned destination"},
				}),
			},
		}

		uc := impl.NewEvaluateRequestPolicyUseCaseImpl(
			&stubBundleRepo{res: result.Success(bundles)},
			engine,
		)

		got := uc.Execute(ctx, sampleInput)
		if !got.IsSuccess {
			t.Fatalf("expected success, got error: %v", got.Err)
		}
		if got.Value.Decision != "BLOCK" {
			t.Fatalf("expected BLOCK, got %s", got.Value.Decision)
		}
		if got.Value.MatchedPolicyID == nil || *got.Value.MatchedPolicyID != "pol-block" {
			t.Fatalf("expected matched policy pol-block, got %v", got.Value.MatchedPolicyID)
		}
	})

	t.Run("audit_only policy records note without blocking execution", func(t *testing.T) {
		bundles := []entities.ActivePolicyModule{
			{PolicyID: "pol-shadow", PolicyName: "Shadow Rule", EnforcementMode: "audit_only"},
		}
		engine := &stubEngineRepo{
			decisionsByPolicyID: map[string]result.Result[entities.PolicyDecisionEntity]{
				"pol-shadow": result.Success(entities.PolicyDecisionEntity{
					Decision: "BLOCK",
					Reasons:  []string{"Would exceed threshold"},
				}),
			},
		}

		uc := impl.NewEvaluateRequestPolicyUseCaseImpl(
			&stubBundleRepo{res: result.Success(bundles)},
			engine,
		)

		got := uc.Execute(ctx, sampleInput)
		if !got.IsSuccess {
			t.Fatalf("expected success, got error: %v", got.Err)
		}
		if got.Value.Decision != "ALLOW" {
			t.Fatalf("expected ALLOW in audit_only mode, got %s", got.Value.Decision)
		}
		if len(got.Value.Reasons) != 1 {
			t.Fatalf("expected 1 audit note, got %d", len(got.Value.Reasons))
		}
	})

	t.Run("propagates bundle repository failure", func(t *testing.T) {
		dbErr := coreerrors.NewDomainError("POLICY_ENGINE_ERROR", "redis down", errors.New("eof"))
		uc := impl.NewEvaluateRequestPolicyUseCaseImpl(
			&stubBundleRepo{res: result.Failure[[]entities.ActivePolicyModule](dbErr)},
			&stubEngineRepo{},
		)

		got := uc.Execute(ctx, sampleInput)
		if got.IsSuccess {
			t.Fatalf("expected failure, got success")
		}
		if got.Err.Code != "POLICY_ENGINE_ERROR" {
			t.Fatalf("expected POLICY_ENGINE_ERROR, got %s", got.Err.Code)
		}
	})
}
