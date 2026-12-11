package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
	vaultentities "foreman/gateway/internal/features/vault/domain/entities"
	"foreman/gateway/internal/features/proxy/domain/entities"
)

type UpstreamForwarderRepository interface {
	Forward(
		ctx context.Context,
		req entities.ProxyRequestEntity,
		cred vaultentities.DecryptedCredentialEntity,
	) result.Result[entities.ProxyResponseEntity]
}
