package errors

import coreerrors "foreman/gateway/internal/core/errors"

func NewUnauthorizedAgentError(message string) *coreerrors.DomainError {
	return coreerrors.NewDomainError("UNAUTHORIZED_AGENT", message, nil)
}

func NewAgentBlockedError(status string) *coreerrors.DomainError {
	return coreerrors.NewDomainError(
		"AGENT_BLOCKED",
		"Agent execution blocked because status is: "+status,
		nil,
	)
}

func NewMissingCredentialBindingError() *coreerrors.DomainError {
	return coreerrors.NewDomainError(
		"MISSING_CREDENTIAL_BINDING",
		"Agent has no default vaulted credential configured",
		nil,
	)
}

func NewUpstreamProxyError(message string, cause error) *coreerrors.DomainError {
	return coreerrors.NewDomainError("UPSTREAM_PROXY_FAILED", message, cause)
}
