package usecases

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/vault/domain/entities"
)

type ResolveCredentialUseCase interface {
	Execute(
		ctx context.Context,
		tenantID string,
		credentialID string,
	) result.Result[entities.DecryptedCredentialEntity]
}
