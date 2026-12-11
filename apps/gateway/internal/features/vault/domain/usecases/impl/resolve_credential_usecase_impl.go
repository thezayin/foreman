package impl

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/vault/domain/entities"
	"foreman/gateway/internal/features/vault/domain/repositories"
	"foreman/gateway/internal/features/vault/domain/usecases"
)

type ResolveCredentialUseCaseImpl struct {
	repo repositories.VaultRepository
}

func NewResolveCredentialUseCaseImpl(
	repo repositories.VaultRepository,
) usecases.ResolveCredentialUseCase {
	return &ResolveCredentialUseCaseImpl{repo: repo}
}

func (u *ResolveCredentialUseCaseImpl) Execute(
	ctx context.Context,
	tenantID string,
	credentialID string,
) result.Result[entities.DecryptedCredentialEntity] {
	return u.repo.GetDecryptedCredential(ctx, tenantID, credentialID)
}
