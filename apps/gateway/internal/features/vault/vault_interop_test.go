package vault_test

import (
	"context"
	"os"
	"testing"

	"foreman/gateway/internal/core/database"
	"foreman/gateway/internal/core/security"
	vaultrepo "foreman/gateway/internal/features/vault/data/repositories"
	vaultuc "foreman/gateway/internal/features/vault/domain/usecases/impl"
)

func TestCrossLanguageEnvelopeDecryption(t *testing.T) {
	tenantID := os.Getenv("TEST_VAULT_TENANT_ID")
	credID := os.Getenv("TEST_VAULT_CRED_ID")
	expectedSecret := os.Getenv("TEST_VAULT_EXPECTED_SECRET")
	if tenantID == "" || credID == "" || expectedSecret == "" {
		t.Skip("skipping live interop check when TEST_VAULT_* env vars are unset")
	}

	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		dbURL = "postgresql://foreman_app:foreman_local_dev_pw@localhost:15432/foreman"
	}
	masterKey := os.Getenv("LOCAL_VAULT_MASTER_KEY")
	if masterKey == "" {
		masterKey = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY="
	}

	ctx := context.Background()
	pool, err := database.NewPostgresPool(ctx, dbURL)
	if err != nil {
		t.Fatalf("connect postgres: %v", err)
	}
	defer pool.Close()

	cipher, err := security.NewAesGcmEnvelopeCipher(masterKey)
	if err != nil {
		t.Fatalf("init cipher: %v", err)
	}

	repo := vaultrepo.NewVaultRepositoryImpl(pool, cipher)
	uc := vaultuc.NewResolveCredentialUseCaseImpl(repo)

	res := uc.Execute(ctx, tenantID, credID)
	if !res.IsSuccess {
		t.Fatalf("expected decryption success, got error: %v", res.Err)
	}
	if res.Value.PlaintextSecret != expectedSecret {
		t.Fatalf("secret mismatch: got %q, want %q", res.Value.PlaintextSecret, expectedSecret)
	}

	wrongTenantRes := uc.Execute(ctx, "99999999-9999-9999-9999-999999999999", credID)
	if wrongTenantRes.IsSuccess {
		t.Fatalf("expected RLS/AAD rejection for wrong tenant, but succeeded")
	}
}
