package errors

import (
	"strings"

	coreerrors "foreman/gateway/internal/core/errors"
)

func NewPolicyBlockedError(reasons []string) *coreerrors.DomainError {
	msg := "Request blocked by active tenant policy"
	if len(reasons) > 0 {
		msg = strings.Join(reasons, "; ")
	}
	return coreerrors.NewDomainError("POLICY_VIOLATION", msg, nil)
}

func NewPolicyHoldRequiredError(ticketID string, reasons []string) *coreerrors.DomainError {
	msg := "Action held for human approval (ticket_id=" + ticketID + ")"
	if len(reasons) > 0 {
		msg += ": " + strings.Join(reasons, "; ")
	}
	return coreerrors.NewDomainError("POLICY_HOLD_REQUIRED", msg, nil)
}

func NewPolicyEvalEngineError(message string, cause error) *coreerrors.DomainError {
	return coreerrors.NewDomainError("POLICY_ENGINE_ERROR", message, cause)
}
