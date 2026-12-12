package impl

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/google/uuid"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/core/security"
	budgetentities "foreman/gateway/internal/features/budgets/domain/entities"
	budgeterrors "foreman/gateway/internal/features/budgets/domain/errors"
	budgetuc "foreman/gateway/internal/features/budgets/domain/usecases"
	notifentities "foreman/gateway/internal/features/notifications/domain/entities"
	notifrepos "foreman/gateway/internal/features/notifications/domain/repositories"
	policyentities "foreman/gateway/internal/features/policy_eval/domain/entities"
	policyerrors "foreman/gateway/internal/features/policy_eval/domain/errors"
	policyuc "foreman/gateway/internal/features/policy_eval/domain/usecases"
	"foreman/gateway/internal/features/proxy/domain/entities"
	proxyerrors "foreman/gateway/internal/features/proxy/domain/errors"
	"foreman/gateway/internal/features/proxy/domain/repositories"
	"foreman/gateway/internal/features/proxy/domain/usecases"
	vaultuc "foreman/gateway/internal/features/vault/domain/usecases"
)

type ProxyAgentRequestUseCaseImpl struct {
	tokenHasher     security.TokenHasher
	ssrfGuard       security.SSRFGuard
	authRepo        repositories.AgentAuthRepository
	auditRepo       repositories.AuditLogRepository
	ticketRepo      repositories.ApprovalTicketRepository
	forwarderRepo   repositories.UpstreamForwarderRepository
	resolveCredUC   vaultuc.ResolveCredentialUseCase
	evalPolicyUC    policyuc.EvaluateRequestPolicyUseCase
	checkBudgetUC   budgetuc.CheckAgentBudgetUseCase
	channelStore    notifrepos.NotificationChannelStore
	notifDispatcher notifrepos.NotificationDispatcher
	dashboardURL    string
}

func NewProxyAgentRequestUseCaseImpl(
	tokenHasher security.TokenHasher,
	ssrfGuard security.SSRFGuard,
	authRepo repositories.AgentAuthRepository,
	auditRepo repositories.AuditLogRepository,
	ticketRepo repositories.ApprovalTicketRepository,
	forwarderRepo repositories.UpstreamForwarderRepository,
	resolveCredUC vaultuc.ResolveCredentialUseCase,
	evalPolicyUC policyuc.EvaluateRequestPolicyUseCase,
	checkBudgetUC budgetuc.CheckAgentBudgetUseCase,
	channelStore notifrepos.NotificationChannelStore,
	notifDispatcher notifrepos.NotificationDispatcher,
	dashboardURL string,
) usecases.ProxyAgentRequestUseCase {
	return &ProxyAgentRequestUseCaseImpl{
		tokenHasher:     tokenHasher,
		ssrfGuard:       ssrfGuard,
		authRepo:        authRepo,
		auditRepo:       auditRepo,
		ticketRepo:      ticketRepo,
		forwarderRepo:   forwarderRepo,
		resolveCredUC:   resolveCredUC,
		evalPolicyUC:    evalPolicyUC,
		checkBudgetUC:   checkBudgetUC,
		channelStore:    channelStore,
		notifDispatcher: notifDispatcher,
		dashboardURL:    dashboardURL,
	}
}

func (u *ProxyAgentRequestUseCaseImpl) Execute(
	ctx context.Context,
	req entities.ProxyRequestEntity,
) result.Result[entities.ProxyResponseEntity] {
	cleanToken := strings.TrimSpace(req.BearerToken)
	if cleanToken == "" {
		return result.Failure[entities.ProxyResponseEntity](
			proxyerrors.NewUnauthorizedAgentError("Missing Foreman agent bearer token"),
		)
	}

	tokenHash := u.tokenHasher.HashToken(cleanToken)
	agentRes := u.authRepo.FindByTokenHash(ctx, tokenHash)
	if !agentRes.IsSuccess {
		return result.Failure[entities.ProxyResponseEntity](agentRes.Err)
	}

	agent := agentRes.Value
	toolName, parsedPayload := policyentities.ExtractToolAndPayload(req.Path, req.Body)

	metaPayload, _ := json.Marshal(map[string]any{
		"method":     req.Method,
		"path":       req.Path,
		"tool_name":  toolName,
		"agent_name": agent.Name,
		"team":       agent.TeamName,
	})

	if agent.Status != "active" {
		reason := "Blocked by gateway: agent status is " + agent.Status
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: "gateway",
			ToolName:     toolName,
			Decision:     "BLOCK",
			Reason:       reason,
			PayloadJSON:  string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](
			proxyerrors.NewAgentBlockedError(agent.Status),
		)
	}

	if agent.DefaultCredentialID == nil || *agent.DefaultCredentialID == "" {
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: "vault",
			ToolName:     toolName,
			Decision:     "BLOCK",
			Reason:       "Blocked: agent has no bound upstream credential",
			PayloadJSON:  string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](
			proxyerrors.NewMissingCredentialBindingError(),
		)
	}

	credRes := u.resolveCredUC.Execute(ctx, agent.TenantID, *agent.DefaultCredentialID)
	if !credRes.IsSuccess {
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: "vault",
			ToolName:     toolName,
			Decision:     "BLOCK",
			Reason:       "Blocked: failed to resolve vaulted credential",
			PayloadJSON:  string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](credRes.Err)
	}

	cred := credRes.Value

	budgetRes := u.checkBudgetUC.Execute(ctx, budgetentities.BudgetCheckInput{
		TenantID:         agent.TenantID,
		AgentID:          agent.ID,
		Provider:         cred.Provider,
		ToolName:         toolName,
		Path:             req.Path,
		RawBody:          req.Body,
		DailyBudgetUSD:   agent.DailyBudgetUSD,
		MonthlyBudgetUSD: agent.MonthlyBudgetUSD,
	})
	if !budgetRes.IsSuccess {
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: cred.Provider,
			ToolName:     toolName,
			Decision:     "BLOCK",
			Reason:       "Budget ledger error: " + budgetRes.Err.Message,
			PayloadJSON:  string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](budgetRes.Err)
	}

	budgetCheck := budgetRes.Value
	if !budgetCheck.Allowed {
		budgetErr := budgeterrors.NewBudgetExceededError(budgetCheck.BlockReason)
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:         agent.TenantID,
			AgentID:          agent.ID,
			TargetSystem:     cred.Provider,
			ToolName:         toolName,
			Decision:         "BLOCK",
			Reason:           budgetCheck.BlockReason,
			EstimatedCostUSD: budgetCheck.EstimatedCostUSD,
			PayloadJSON:      string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](budgetErr)
	}

	policyRes := u.evalPolicyUC.Execute(ctx, policyentities.PolicyEvaluationInput{
		TenantID:     agent.TenantID,
		AgentID:      agent.ID,
		AgentName:    agent.Name,
		TeamName:     agent.TeamName,
		TargetSystem: cred.Provider,
		ToolName:     toolName,
		Method:       req.Method,
		Path:         req.Path,
		Payload:      parsedPayload,
	})
	if !policyRes.IsSuccess {
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: cred.Provider,
			ToolName:     toolName,
			Decision:     "BLOCK",
			Reason:       "Policy engine error: " + policyRes.Err.Message,
			PayloadJSON:  string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](policyRes.Err)
	}

	decision := policyRes.Value
	if decision.Decision == "BLOCK" {
		blockErr := policyerrors.NewPolicyBlockedError(decision.Reasons)
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:         agent.TenantID,
			AgentID:          agent.ID,
			PolicyID:         decision.MatchedPolicyID,
			TargetSystem:     cred.Provider,
			ToolName:         toolName,
			Decision:         "BLOCK",
			Reason:           blockErr.Message,
			EstimatedCostUSD: budgetCheck.EstimatedCostUSD,
			PayloadJSON:      string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](blockErr)
	}

	if decision.Decision == "HOLD" {
		idemKey := strings.TrimSpace(req.IdempotencyKey)
		if idemKey == "" {
			idemKey = uuid.NewString()
		}
		summaryMap := map[string]any{
			"agent_name":         agent.Name,
			"team_name":          agent.TeamName,
			"method":             req.Method,
			"path":               req.Path,
			"tool_name":          toolName,
			"estimated_cost_usd": budgetCheck.EstimatedCostUSD,
			"reasons":            decision.Reasons,
		}
		summaryBytes, _ := json.Marshal(summaryMap)

		ticketRes := u.ticketRepo.CreatePendingTicket(ctx, entities.CreateApprovalTicketInput{
			TenantID:          agent.TenantID,
			AgentID:           agent.ID,
			PolicyID:          decision.MatchedPolicyID,
			CredentialID:      cred.CredentialID,
			IdempotencyKey:    idemKey,
			TargetSystem:      cred.Provider,
			ToolName:          toolName,
			HTTPMethod:        req.Method,
			RequestPath:       req.Path,
			RawQuery:          req.RawQuery,
			RawRequestPayload: string(req.Body),
			SummaryJSON:       string(summaryBytes),
		})
		if !ticketRes.IsSuccess {
			return result.Failure[entities.ProxyResponseEntity](ticketRes.Err)
		}

		holdErr := policyerrors.NewPolicyHoldRequiredError(ticketRes.Value, decision.Reasons)
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:         agent.TenantID,
			AgentID:          agent.ID,
			PolicyID:         decision.MatchedPolicyID,
			TargetSystem:     cred.Provider,
			ToolName:         toolName,
			Decision:         "HOLD",
			Reason:           holdErr.Message,
			EstimatedCostUSD: budgetCheck.EstimatedCostUSD,
			PayloadJSON:      string(metaPayload),
		})

		if u.channelStore != nil && u.notifDispatcher != nil {
			if channels, chErr := u.channelStore.ListEnabledChannels(ctx, agent.TenantID); chErr == nil && len(channels) > 0 {
				u.notifDispatcher.DispatchHoldEventAsync(channels, notifentities.HoldNotificationEvent{
					TicketID:     ticketRes.Value,
					TenantID:     agent.TenantID,
					AgentID:      agent.ID,
					AgentName:    agent.Name,
					TargetSystem: cred.Provider,
					ToolName:     toolName,
					HTTPMethod:   req.Method,
					RequestPath:  req.Path,
					Reasons:      decision.Reasons,
					Summary:      summaryMap,
					DashboardURL: u.dashboardURL,
					OccurredAt:   time.Now().UTC(),
				})
			}
		}

		return result.Failure[entities.ProxyResponseEntity](holdErr)
	}

	if err := u.ssrfGuard.ValidateTargetURL(cred.UpstreamBaseURL); err != nil {
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: cred.Provider,
			ToolName:     toolName,
			Decision:     "BLOCK",
			Reason:       "Blocked by SSRF guard: " + err.Error(),
			PayloadJSON:  string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](
			proxyerrors.NewUpstreamProxyError("Target upstream URL failed SSRF guard", err),
		)
	}

	forwardRes := u.forwarderRepo.Forward(ctx, req, cred)
	if !forwardRes.IsSuccess {
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: cred.Provider,
			ToolName:     toolName,
			Decision:     "BLOCK",
			Reason:       "Upstream forward error: " + forwardRes.Err.Message,
			PayloadJSON:  string(metaPayload),
		})
		return forwardRes
	}

	allowReason := "Passed identity, budget, OPA policy, and credential injection"
	if len(decision.Reasons) > 0 {
		allowReason += " (" + strings.Join(decision.Reasons, "; ") + ")"
	}

	_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
		TenantID:         agent.TenantID,
		AgentID:          agent.ID,
		TargetSystem:     cred.Provider,
		ToolName:         toolName,
		Decision:         "ALLOW",
		Reason:           allowReason,
		EstimatedCostUSD: budgetCheck.EstimatedCostUSD,
		PayloadJSON:      string(metaPayload),
	})

	return forwardRes
}
