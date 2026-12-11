package errors

import coreerrors "foreman/gateway/internal/core/errors"

func NewCredentialNotFoundError(credentialID string) *coreerrors.DomainError {
	return coreerrors.NewDomainError(
		"CREDENTIAL_NOT_FOUND",
		"Credential not found for tenant: "+credentialID,
		nil,
	)
}

func NewVaultDecryptError(message string, cause error) *coreerrors.DomainError {
	return coreerrors.NewDomainError("VAULT_DECRYPT_FAILED", message, cause)
}
