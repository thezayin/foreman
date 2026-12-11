package errors

import coreerrors "foreman/gateway/internal/core/errors"

func NewBudgetExceededError(reason string) *coreerrors.DomainError {
	return coreerrors.NewDomainError("BUDGET_EXCEEDED", reason, nil)
}

func NewBudgetLedgerError(message string, cause error) *coreerrors.DomainError {
	return coreerrors.NewDomainError("BUDGET_LEDGER_ERROR", message, cause)
}
