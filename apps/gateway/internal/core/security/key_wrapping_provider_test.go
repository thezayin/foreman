package security

import (
	"encoding/base64"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

func TestVaultTransitProvider_EnvelopeRoundTrip(t *testing.T) {
	var mu sync.Mutex
	store := map[string]string{}

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("X-Vault-Token") != "hvs.go-test" {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		var body map[string]string
		_ = json.NewDecoder(r.Body).Decode(&body)
		mu.Lock()
		defer mu.Unlock()

		if strings.HasSuffix(r.URL.Path, "/encrypt/foreman-tenant-kek") {
			token := "vault:v1:" + body["context"]
			store[token] = body["plaintext"]
			_ = json.NewEncoder(w).Encode(map[string]any{"data": map[string]string{"ciphertext": token}})
			return
		}
		if strings.HasSuffix(r.URL.Path, "/decrypt/foreman-tenant-kek") {
			plain := store[body["ciphertext"]]
			_ = json.NewEncoder(w).Encode(map[string]any{"data": map[string]string{"plaintext": plain}})
			return
		}
		w.WriteHeader(http.StatusNotFound)
	}))
	defer srv.Close()

	provider, err := NewVaultTransitKeyProvider(srv.URL, "hvs.go-test", "transit", "foreman-tenant-kek", srv.Client())
	if err != nil {
		t.Fatalf("NewVaultTransitKeyProvider: %v", err)
	}

	cipher := NewProviderEnvelopeCipher(provider)
	encSecret, wrappedDEK, iv, err := cipher.Encrypt("tenant-eu-1", "sk_live_vault_transit_secret")
	if err != nil {
		t.Fatalf("Encrypt: %v", err)
	}
	if !strings.HasPrefix(string(wrappedDEK), "vault:v1:") {
		t.Fatalf("expected vault:v1: wrapped DEK, got %q", string(wrappedDEK))
	}

	recovered, err := cipher.Decrypt("tenant-eu-1", encSecret, wrappedDEK, iv)
	if err != nil {
		t.Fatalf("Decrypt: %v", err)
	}
	if recovered != "sk_live_vault_transit_secret" {
		t.Fatalf("recovered mismatch: got %q", recovered)
	}
}

func TestAwsKmsProvider_EnvelopeRoundTripWithSigV4(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		auth := r.Header.Get("Authorization")
		if !strings.HasPrefix(auth, "AWS4-HMAC-SHA256 Credential=AKIA_GO_TEST/") {
			w.WriteHeader(http.StatusUnauthorized)
			return
		}
		target := r.Header.Get("X-Amz-Target")
		var body map[string]any
		_ = json.NewDecoder(r.Body).Decode(&body)

		if target == "TrentService.Encrypt" {
			plainBytes, _ := base64.StdEncoding.DecodeString(body["Plaintext"].(string))
			wrapped := append([]byte("kms-blob:"), plainBytes...)
			_ = json.NewEncoder(w).Encode(map[string]string{
				"CiphertextBlob": base64.StdEncoding.EncodeToString(wrapped),
			})
			return
		}
		if target == "TrentService.Decrypt" {
			blobBytes, _ := base64.StdEncoding.DecodeString(body["CiphertextBlob"].(string))
			plain := strings.TrimPrefix(string(blobBytes), "kms-blob:")
			_ = json.NewEncoder(w).Encode(map[string]string{
				"Plaintext": base64.StdEncoding.EncodeToString([]byte(plain)),
			})
			return
		}
		w.WriteHeader(http.StatusBadRequest)
	}))
	defer srv.Close()

	provider, err := NewAwsKmsKeyProvider(
		"arn:aws:kms:eu-west-2:123456789012:key/go-test",
		"eu-west-2",
		"AKIA_GO_TEST",
		"SECRET_GO_TEST",
		srv.URL,
		srv.Client(),
	)
	if err != nil {
		t.Fatalf("NewAwsKmsKeyProvider: %v", err)
	}

	cipher := NewProviderEnvelopeCipher(provider)
	encSecret, wrappedDEK, iv, err := cipher.Encrypt("tenant-uk-2", "sk-ant-aws-kms-go")
	if err != nil {
		t.Fatalf("Encrypt: %v", err)
	}

	recovered, err := cipher.Decrypt("tenant-uk-2", encSecret, wrappedDEK, iv)
	if err != nil {
		t.Fatalf("Decrypt: %v", err)
	}
	if recovered != "sk-ant-aws-kms-go" {
		t.Fatalf("recovered mismatch: got %q", recovered)
	}
}
