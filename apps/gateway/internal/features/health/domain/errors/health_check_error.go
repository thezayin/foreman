package errors

import coreerrors "foreman/gateway/internal/core/errors"

func NewHealthCheckError(message string, cause error) *coreerrors.DomainError {
	return coreerrors.NewDomainError("HEALTH_CHECK_FAILED", message, cause)
}
