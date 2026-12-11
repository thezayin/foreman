package impl

import (
	"context"
	"encoding/json"
	"strings"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/core/security"
	"foreman/gateway/internal/features/proxy/domain/entities"
	proxyerrors "foreman/gateway/internal/features/proxy/domain/errors"
	"foreman/gateway/internal/features/proxy/domain/repositories"
	"foreman/gateway/internal/features/proxy/domain/usecases"
	vaultuc "foreman/gateway/internal/features/vault/domain/usecases"
)

type ProxyAgentRequestUseCaseImpl struct {
	tokenHasher      security.TokenHasher
	ssrfGuard        security.SSRFGuard
	authRepo         repositories.AgentAuthRepository
	auditRepo        repositories.AuditLogRepository
	forwarderRepo    repositories.UpstreamForwarderRepository
	resolveCredUC    vaultuc.ResolveCredentialUseCase
}

func NewProxyAgentRequestUseCaseImpl(
	tokenHasher security.TokenHasher,
	ssrfGuard security.SSRFGuard,
	authRepo repositories.AgentAuthRepository,
	auditRepo repositories.AuditLogRepository,
	forwarderRepo repositories.UpstreamForwarderRepository,
	resolveCredUC vaultuc.ResolveCredentialUseCase,
) usecases.ProxyAgentRequestUseCase {
	return &ProxyAgentRequestUseCaseImpl{
		tokenHasher:   tokenHasher,
		ssrfGuard:     ssrfGuard,
		authRepo:      authRepo,
		auditRepo:     auditRepo,
		forwarderRepo: forwarderRepo,
		resolveCredUC: resolveCredUC,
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
	metaPayload, _ := json.Marshal(map[string]string{
		"method":     req.Method,
		"path":       req.Path,
		"agent_name": agent.Name,
		"team":       agent.TeamName,
	})

	if agent.Status != "active" {
		reason := "Blocked by gateway: agent status is " + agent.Status
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: "gateway",
			ToolName:     req.Path,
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
			ToolName:     req.Path,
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
			ToolName:     req.Path,
			Decision:     "BLOCK",
			Reason:       "Blocked: failed to resolve vaulted credential",
			PayloadJSON:  string(metaPayload),
		})
		return result.Failure[entities.ProxyResponseEntity](credRes.Err)
	}

	cred := credRes.Value
	if err := u.ssrfGuard.ValidateTargetURL(cred.UpstreamBaseURL); err != nil {
		_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
			TenantID:     agent.TenantID,
			AgentID:      agent.ID,
			TargetSystem: cred.Provider,
			ToolName:     req.Path,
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
			ToolName:     req.Path,
			Decision:     "BLOCK",
			Reason:       "Upstream forward error: " + forwardRes.Err.Message,
			PayloadJSON:  string(metaPayload),
		})
		return forwardRes
	}

	_ = u.auditRepo.RecordEvent(ctx, entities.AuditRecordEntity{
		TenantID:     agent.TenantID,
		AgentID:      agent.ID,
		TargetSystem: cred.Provider,
		ToolName:     req.Path,
		Decision:     "ALLOW",
		Reason:       "Passed identity check and credential injection",
		PayloadJSON:  string(metaPayload),
	})

	return forwardRes
}
