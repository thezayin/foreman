package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/vault/domain/entities"
)

type VaultRepository interface {
	GetDecryptedCredential(
		ctx context.Context,
		tenantID string,
		credentialID string,
	) result.Result[entities.DecryptedCredentialEntity]
}
