package impl_test

import (
	"context"
	"errors"
	"testing"

	coreerrors "foreman/gateway/internal/core/errors"
	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/core/security"
	budgetentities "foreman/gateway/internal/features/budgets/domain/entities"
	notifentities "foreman/gateway/internal/features/notifications/domain/entities"
	policyentities "foreman/gateway/internal/features/policy_eval/domain/entities"
	"foreman/gateway/internal/features/proxy/domain/entities"
	"foreman/gateway/internal/features/proxy/domain/usecases/impl"
	vaultentities "foreman/gateway/internal/features/vault/domain/entities"
)

type mockAuthRepo struct {
	res result.Result[entities.AuthenticatedAgentEntity]
}

func (m *mockAuthRepo) FindByTokenHash(
	_ context.Context,
	_ string,
) result.Result[entities.AuthenticatedAgentEntity] {
	return m.res
}

type mockAuditRepo struct {
	events []entities.AuditRecordEntity
}

func (m *mockAuditRepo) RecordEvent(_ context.Context, record entities.AuditRecordEntity) error {
	m.events = append(m.events, record)
	return nil
}

type mockTicketRepo struct {
	created []entities.CreateApprovalTicketInput
	res     result.Result[string]
}

func (m *mockTicketRepo) CreatePendingTicket(
	_ context.Context,
	ticket entities.CreateApprovalTicketInput,
) result.Result[string] {
	m.created = append(m.created, ticket)
	return m.res
}

type mockForwarderRepo struct {
	called bool
	res    result.Result[entities.ProxyResponseEntity]
}

func (m *mockForwarderRepo) Forward(
	_ context.Context,
	_ entities.ProxyRequestEntity,
	_ vaultentities.DecryptedCredentialEntity,
) result.Result[entities.ProxyResponseEntity] {
	m.called = true
	return m.res
}

type mockResolveCredUC struct {
	called bool
	res    result.Result[vaultentities.DecryptedCredentialEntity]
}

func (m *mockResolveCredUC) Execute(
	_ context.Context,
	_ string,
	_ string,
) result.Result[vaultentities.DecryptedCredentialEntity] {
	m.called = true
	return m.res
}

type mockEvalPolicyUC struct {
	res result.Result[policyentities.PolicyDecisionEntity]
}

func (m *mockEvalPolicyUC) Execute(
	_ context.Context,
	_ policyentities.PolicyEvaluationInput,
) result.Result[policyentities.PolicyDecisionEntity] {
	return m.res
}

type mockCheckBudgetUC struct {
	res result.Result[budgetentities.BudgetCheckResult]
}

func (m *mockCheckBudgetUC) Execute(
	_ context.Context,
	_ budgetentities.BudgetCheckInput,
) result.Result[budgetentities.BudgetCheckResult] {
	if m.res.IsSuccess || m.res.Err != nil {
		return m.res
	}
	return result.Success(budgetentities.BudgetCheckResult{Allowed: true, EstimatedCostUSD: 0.002})
}

type mockSSRFGuard struct {
	err error
}

func (m *mockSSRFGuard) ValidateTargetURL(_ string) error {
	return m.err
}

type mockChannelStore struct {
	channels []notifentities.NotificationChannel
	err      error
}

func (m *mockChannelStore) ListEnabledChannels(
	_ context.Context,
	_ string,
) ([]notifentities.NotificationChannel, error) {
	return m.channels, m.err
}

type mockNotificationDispatcher struct {
	asyncDispatches []notifentities.HoldNotificationEvent
	lastChannels    []notifentities.NotificationChannel
}

func (m *mockNotificationDispatcher) DispatchHoldEvent(
	_ context.Context,
	_ []notifentities.NotificationChannel,
	_ notifentities.HoldNotificationEvent,
) error {
	return nil
}

func (m *mockNotificationDispatcher) DispatchHoldEventAsync(
	channels []notifentities.NotificationChannel,
	event notifentities.HoldNotificationEvent,
) {
	m.lastChannels = channels
	m.asyncDispatches = append(m.asyncDispatches, event)
}

func TestProxyAgentRequestUseCaseImpl(t *testing.T) {
	ctx := context.Background()
	credID := "cred-123"
	polID := "pol-999"

	activeAgent := entities.AuthenticatedAgentEntity{
		ID:                  "agent-1",
		TenantID:            "tenant-1",
		Name:                "treasury-bot",
		TeamName:            "finance",
		DefaultCredentialID: &credID,
		Status:              "active",
	}

	decryptedCred := vaultentities.DecryptedCredentialEntity{
		CredentialID:    credID,
		TenantID:        "tenant-1",
		Provider:        "stripe",
		UpstreamBaseURL: "https://api.stripe.com",
		AuthHeaderName:  "Authorization",
		AuthScheme:      "Bearer",
		PlaintextSecret: "sk_live_secret",
	}

	t.Run("rejects request missing bearer token", func(t *testing.T) {
		uc := impl.NewProxyAgentRequestUseCaseImpl(
			security.NewSha256TokenHasher(),
			&mockSSRFGuard{},
			&mockAuthRepo{},
			&mockAuditRepo{},
			&mockTicketRepo{},
			&mockForwarderRepo{},
			&mockResolveCredUC{},
			&mockEvalPolicyUC{},
			&mockCheckBudgetUC{},
			&mockChannelStore{},
			&mockNotificationDispatcher{},
			"http://localhost:3000",
		)

		got := uc.Execute(ctx, entities.ProxyRequestEntity{Method: "POST", Path: "/v1/payouts"})
		if got.IsSuccess || got.Err.Code != "UNAUTHORIZED_AGENT" {
			t.Fatalf("expected UNAUTHORIZED_AGENT, got %+v", got)
		}
	})

	t.Run("blocks kill_switched agent before credential lookup or upstream forward", func(t *testing.T) {
		killedAgent := activeAgent
		killedAgent.Status = "kill_switched"

		auditRepo := &mockAuditRepo{}
		credUC := &mockResolveCredUC{}
		forwarder := &mockForwarderRepo{}

		uc := impl.NewProxyAgentRequestUseCaseImpl(
			security.NewSha256TokenHasher(),
			&mockSSRFGuard{},
			&mockAuthRepo{res: result.Success(killedAgent)},
			auditRepo,
			&mockTicketRepo{},
			forwarder,
			credUC,
			&mockEvalPolicyUC{},
			&mockCheckBudgetUC{},
			&mockChannelStore{},
			&mockNotificationDispatcher{},
			"http://localhost:3000",
		)

		got := uc.Execute(ctx, entities.ProxyRequestEntity{
			BearerToken: "fm_agt_live_token",
			Method:      "POST",
			Path:        "/v1/payouts",
		})
		if got.IsSuccess || got.Err.Code != "AGENT_BLOCKED" {
			t.Fatalf("expected AGENT_BLOCKED, got %+v", got)
		}
		if credUC.called || forwarder.called {
			t.Fatalf("expected no credential lookup or upstream forward for kill-switched agent")
		}
		if len(auditRepo.events) != 1 || auditRepo.events[0].Decision != "BLOCK" {
			t.Fatalf("expected 1 BLOCK audit event, got %+v", auditRepo.events)
		}
	})

	t.Run("blocks request when daily or monthly budget cap is exceeded", func(t *testing.T) {
		auditRepo := &mockAuditRepo{}
		forwarder := &mockForwarderRepo{}

		uc := impl.NewProxyAgentRequestUseCaseImpl(
			security.NewSha256TokenHasher(),
			&mockSSRFGuard{},
			&mockAuthRepo{res: result.Success(activeAgent)},
			auditRepo,
			&mockTicketRepo{},
			forwarder,
			&mockResolveCredUC{res: result.Success(decryptedCred)},
			&mockEvalPolicyUC{},
			&mockCheckBudgetUC{
				res: result.Success(budgetentities.BudgetCheckResult{
					Allowed:          false,
					EstimatedCostUSD: 0.05,
					BlockReason:      "Daily budget cap exceeded",
				}),
			},
			&mockChannelStore{},
			&mockNotificationDispatcher{},
			"http://localhost:3000",
		)

		got := uc.Execute(ctx, entities.ProxyRequestEntity{
			BearerToken: "fm_agt_live_token",
			Method:      "POST",
			Path:        "/v1/payouts",
		})
		if got.IsSuccess || got.Err.Code != "BUDGET_EXCEEDED" {
			t.Fatalf("expected BUDGET_EXCEEDED, got %+v", got)
		}
		if forwarder.called {
			t.Fatalf("expected upstream forwarder not to be called when budget exceeded")
		}
		if len(auditRepo.events) != 1 || auditRepo.events[0].Decision != "BLOCK" {
			t.Fatalf("expected 1 BLOCK audit event, got %+v", auditRepo.events)
		}
	})

	t.Run("blocks request when OPA policy returns BLOCK", func(t *testing.T) {
		auditRepo := &mockAuditRepo{}
		forwarder := &mockForwarderRepo{}

		uc := impl.NewProxyAgentRequestUseCaseImpl(
			security.NewSha256TokenHasher(),
			&mockSSRFGuard{},
			&mockAuthRepo{res: result.Success(activeAgent)},
			auditRepo,
			&mockTicketRepo{},
			forwarder,
			&mockResolveCredUC{res: result.Success(decryptedCred)},
			&mockEvalPolicyUC{
				res: result.Success(policyentities.PolicyDecisionEntity{
					Decision:        "BLOCK",
					Reasons:         []string{"Delete tool forbidden"},
					MatchedPolicyID: &polID,
				}),
			},
			&mockCheckBudgetUC{},
			&mockChannelStore{},
			&mockNotificationDispatcher{},
			"http://localhost:3000",
		)

		got := uc.Execute(ctx, entities.ProxyRequestEntity{
			BearerToken: "fm_agt_live_token",
			Method:      "POST",
			Path:        "/v1/customers",
			Body:        []byte(`{"tool_name":"delete_customer"}`),
		})
		if got.IsSuccess || got.Err.Code != "POLICY_VIOLATION" {
			t.Fatalf("expected POLICY_VIOLATION, got %+v", got)
		}
		if forwarder.called {
			t.Fatalf("expected upstream forwarder not to be called on policy BLOCK")
		}
		if len(auditRepo.events) != 1 || auditRepo.events[0].Decision != "BLOCK" {
			t.Fatalf("expected 1 BLOCK audit event, got %+v", auditRepo.events)
		}
	})

	t.Run("creates approval ticket and dispatches HOLD notifications", func(t *testing.T) {
		auditRepo := &mockAuditRepo{}
		ticketRepo := &mockTicketRepo{res: result.Success("ticket-abc")}
		forwarder := &mockForwarderRepo{}
		channelStore := &mockChannelStore{
			channels: []notifentities.NotificationChannel{
				{
					ID:          "ch-slack-1",
					TenantID:    "tenant-1",
					Name:        "Finance Slack",
					ChannelType: notifentities.ChannelTypeSlackWebhook,
					WebhookURL:  "https://hooks.slack.com/services/T000/B000/XXX",
					Enabled:     true,
				},
			},
		}
		notifDispatcher := &mockNotificationDispatcher{}

		uc := impl.NewProxyAgentRequestUseCaseImpl(
			security.NewSha256TokenHasher(),
			&mockSSRFGuard{},
			&mockAuthRepo{res: result.Success(activeAgent)},
			auditRepo,
			ticketRepo,
			forwarder,
			&mockResolveCredUC{res: result.Success(decryptedCred)},
			&mockEvalPolicyUC{
				res: result.Success(policyentities.PolicyDecisionEntity{
					Decision:        "HOLD",
					Reasons:         []string{"Amount exceeds 5000"},
					MatchedPolicyID: &polID,
				}),
			},
			&mockCheckBudgetUC{},
			channelStore,
			notifDispatcher,
			"http://localhost:3000",
		)

		got := uc.Execute(ctx, entities.ProxyRequestEntity{
			BearerToken:    "fm_agt_live_token",
			IdempotencyKey: "idem-001",
			Method:         "POST",
			Path:           "/v1/payouts",
			Body:           []byte(`{"tool_name":"create_payout","amount":6200}`),
		})
		if got.IsSuccess || got.Err.Code != "POLICY_HOLD_REQUIRED" {
			t.Fatalf("expected POLICY_HOLD_REQUIRED, got %+v", got)
		}
		if forwarder.called {
			t.Fatalf("expected upstream forwarder not to be called on HOLD")
		}
		if len(ticketRepo.created) != 1 || ticketRepo.created[0].IdempotencyKey != "idem-001" {
			t.Fatalf("expected pending ticket with idem-001, got %+v", ticketRepo.created)
		}
		if len(auditRepo.events) != 1 || auditRepo.events[0].Decision != "HOLD" {
			t.Fatalf("expected 1 HOLD audit event, got %+v", auditRepo.events)
		}
		if len(notifDispatcher.asyncDispatches) != 1 {
			t.Fatalf("expected 1 async HOLD notification dispatch, got %d", len(notifDispatcher.asyncDispatches))
		}
		dispatched := notifDispatcher.asyncDispatches[0]
		if dispatched.TicketID != "ticket-abc" || dispatched.AgentName != "treasury-bot" || dispatched.DashboardURL != "http://localhost:3000" {
			t.Fatalf("unexpected HOLD notification payload: %+v", dispatched)
		}
	})

	t.Run("blocks request when target fails SSRF guard", func(t *testing.T) {
		auditRepo := &mockAuditRepo{}
		forwarder := &mockForwarderRepo{}

		uc := impl.NewProxyAgentRequestUseCaseImpl(
			security.NewSha256TokenHasher(),
			&mockSSRFGuard{err: errors.New("link-local metadata IP blocked")},
			&mockAuthRepo{res: result.Success(activeAgent)},
			auditRepo,
			&mockTicketRepo{},
			forwarder,
			&mockResolveCredUC{res: result.Success(decryptedCred)},
			&mockEvalPolicyUC{
				res: result.Success(policyentities.PolicyDecisionEntity{Decision: "ALLOW"}),
			},
			&mockCheckBudgetUC{},
			&mockChannelStore{},
			&mockNotificationDispatcher{},
			"http://localhost:3000",
		)

		got := uc.Execute(ctx, entities.ProxyRequestEntity{
			BearerToken: "fm_agt_live_token",
			Method:      "POST",
			Path:        "/v1/payouts",
		})
		if got.IsSuccess || got.Err.Code != "UPSTREAM_PROXY_FAILED" {
			t.Fatalf("expected UPSTREAM_PROXY_FAILED, got %+v", got)
		}
		if forwarder.called {
			t.Fatalf("expected upstream forwarder not to be called when SSRF guard triggers")
		}
	})

	t.Run("forwards request and logs ALLOW when policy, budget, and SSRF pass", func(t *testing.T) {
		auditRepo := &mockAuditRepo{}
		forwarder := &mockForwarderRepo{
			res: result.Success(entities.ProxyResponseEntity{
				StatusCode: 200,
				Body:       []byte(`{"ok":true}`),
			}),
		}

		uc := impl.NewProxyAgentRequestUseCaseImpl(
			security.NewSha256TokenHasher(),
			&mockSSRFGuard{},
			&mockAuthRepo{res: result.Success(activeAgent)},
			auditRepo,
			&mockTicketRepo{},
			forwarder,
			&mockResolveCredUC{res: result.Success(decryptedCred)},
			&mockEvalPolicyUC{
				res: result.Success(policyentities.PolicyDecisionEntity{Decision: "ALLOW"}),
			},
			&mockCheckBudgetUC{},
			&mockChannelStore{},
			&mockNotificationDispatcher{},
			"http://localhost:3000",
		)

		got := uc.Execute(ctx, entities.ProxyRequestEntity{
			BearerToken: "fm_agt_live_token",
			Method:      "POST",
			Path:        "/v1/payouts",
			Body:        []byte(`{"tool_name":"create_payout","amount":250}`),
		})
		if !got.IsSuccess || got.Value.StatusCode != 200 {
			t.Fatalf("expected 200 response, got %+v", got)
		}
		if !forwarder.called {
			t.Fatalf("expected upstream forwarder to execute")
		}
		if len(auditRepo.events) != 1 || auditRepo.events[0].Decision != "ALLOW" {
			t.Fatalf("expected 1 ALLOW audit event, got %+v", auditRepo.events)
		}
	})

	_ = coreerrors.DomainError{}
}
