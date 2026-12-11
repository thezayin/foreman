package repositories

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/core/security"
	"foreman/gateway/internal/features/vault/domain/entities"
	vaulterrors "foreman/gateway/internal/features/vault/domain/errors"
	"foreman/gateway/internal/features/vault/domain/repositories"
)

type VaultRepositoryImpl struct {
	pgPool *pgxpool.Pool
	cipher security.EnvelopeCipher
}

func NewVaultRepositoryImpl(
	pgPool *pgxpool.Pool,
	cipher security.EnvelopeCipher,
) repositories.VaultRepository {
	return &VaultRepositoryImpl{
		pgPool: pgPool,
		cipher: cipher,
	}
}

func (r *VaultRepositoryImpl) GetDecryptedCredential(
	ctx context.Context,
	tenantID string,
	credentialID string,
) result.Result[entities.DecryptedCredentialEntity] {
	tx, err := r.pgPool.Begin(ctx)
	if err != nil {
		return result.Failure[entities.DecryptedCredentialEntity](
			vaulterrors.NewVaultDecryptError("begin tenant transaction", err),
		)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SELECT set_config('app.current_tenant_id', $1, true)", tenantID); err != nil {
		return result.Failure[entities.DecryptedCredentialEntity](
			vaulterrors.NewVaultDecryptError("set tenant session context", err),
		)
	}

	var provider string
	var upstreamBaseURL string
	var authHeaderName string
	var authScheme string
	var encryptedSecret []byte
	var wrappedDEK []byte
	var iv []byte

	err = tx.QueryRow(ctx, `
		SELECT provider, upstream_base_url, auth_header_name, auth_scheme,
		       encrypted_secret, wrapped_dek, iv
		FROM credentials
		WHERE id = $1
	`, credentialID).Scan(
		&provider,
		&upstreamBaseURL,
		&authHeaderName,
		&authScheme,
		&encryptedSecret,
		&wrappedDEK,
		&iv,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return result.Failure[entities.DecryptedCredentialEntity](
				vaulterrors.NewCredentialNotFoundError(credentialID),
			)
		}
		return result.Failure[entities.DecryptedCredentialEntity](
			vaulterrors.NewVaultDecryptError("query credential row", err),
		)
	}

	if err := tx.Commit(ctx); err != nil {
		return result.Failure[entities.DecryptedCredentialEntity](
			vaulterrors.NewVaultDecryptError("commit tenant read transaction", err),
		)
	}

	plaintextSecret, err := r.cipher.Decrypt(tenantID, encryptedSecret, wrappedDEK, iv)
	if err != nil {
		return result.Failure[entities.DecryptedCredentialEntity](
			vaulterrors.NewVaultDecryptError("decrypt envelope secret", err),
		)
	}

	return result.Success(entities.DecryptedCredentialEntity{
		CredentialID:    credentialID,
		TenantID:        tenantID,
		Provider:        provider,
		UpstreamBaseURL: upstreamBaseURL,
		AuthHeaderName:  authHeaderName,
		AuthScheme:      authScheme,
		PlaintextSecret: plaintextSecret,
	})
}
