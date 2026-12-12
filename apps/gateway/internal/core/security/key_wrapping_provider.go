package security

import (
	"bytes"
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

type KeyWrappingProvider interface {
	ProviderName() string
	WrapDEK(ctx context.Context, tenantID string, plaintextDEK []byte) ([]byte, error)
	UnwrapDEK(ctx context.Context, tenantID string, wrappedDEK []byte) ([]byte, error)
}

type LocalMasterKeyProvider struct {
	masterKey []byte
}

func NewLocalMasterKeyProvider(masterKeyB64 string) (*LocalMasterKeyProvider, error) {
	rawKey, err := base64.StdEncoding.DecodeString(masterKeyB64)
	if err != nil {
		return nil, fmt.Errorf("decode master key: %w", err)
	}
	if len(rawKey) != 32 {
		return nil, errors.New("master key must decode to 32 bytes")
	}
	return &LocalMasterKeyProvider{masterKey: rawKey}, nil
}

func (p *LocalMasterKeyProvider) ProviderName() string {
	return "local"
}

func (p *LocalMasterKeyProvider) WrapDEK(
	_ context.Context,
	tenantID string,
	plaintextDEK []byte,
) ([]byte, error) {
	dekIV := make([]byte, 12)
	if _, err := io.ReadFull(rand.Reader, dekIV); err != nil {
		return nil, fmt.Errorf("generate dek iv: %w", err)
	}
	block, err := aes.NewCipher(p.masterKey)
	if err != nil {
		return nil, fmt.Errorf("init master cipher: %w", err)
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, fmt.Errorf("init master gcm: %w", err)
	}
	sealed := gcm.Seal(nil, dekIV, plaintextDEK, []byte(tenantID))
	return append(dekIV, sealed...), nil
}

func (p *LocalMasterKeyProvider) UnwrapDEK(
	_ context.Context,
	tenantID string,
	wrappedDEK []byte,
) ([]byte, error) {
	if len(wrappedDEK) < 28 {
		return nil, errors.New("wrapped DEK payload is too short")
	}
	block, err := aes.NewCipher(p.masterKey)
	if err != nil {
		return nil, fmt.Errorf("init master cipher: %w", err)
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, fmt.Errorf("init master gcm: %w", err)
	}
	dek, err := gcm.Open(nil, wrappedDEK[:12], wrappedDEK[12:], []byte(tenantID))
	if err != nil {
		return nil, fmt.Errorf("unwrap dek: %w", err)
	}
	return dek, nil
}

type VaultTransitKeyProvider struct {
	vaultAddr  string
	vaultToken string
	mountPath  string
	keyName    string
	client     *http.Client
}

func NewVaultTransitKeyProvider(
	vaultAddr string,
	vaultToken string,
	mountPath string,
	keyName string,
	client *http.Client,
) (*VaultTransitKeyProvider, error) {
	cleanAddr := strings.TrimRight(strings.TrimSpace(vaultAddr), "/")
	if cleanAddr == "" {
		return nil, errors.New("vaultAddr is required for vault_transit provider")
	}
	if strings.TrimSpace(vaultToken) == "" {
		return nil, errors.New("vaultToken is required for vault_transit provider")
	}
	resolvedClient := client
	if resolvedClient == nil {
		resolvedClient = &http.Client{Timeout: 8 * time.Second}
	}
	mount := strings.Trim(strings.TrimSpace(mountPath), "/")
	if mount == "" {
		mount = "transit"
	}
	key := strings.TrimSpace(keyName)
	if key == "" {
		key = "foreman-tenant-kek"
	}
	return &VaultTransitKeyProvider{
		vaultAddr:  cleanAddr,
		vaultToken: strings.TrimSpace(vaultToken),
		mountPath:  mount,
		keyName:    key,
		client:     resolvedClient,
	}, nil
}

func (p *VaultTransitKeyProvider) ProviderName() string {
	return "vault_transit"
}

func (p *VaultTransitKeyProvider) WrapDEK(
	ctx context.Context,
	tenantID string,
	plaintextDEK []byte,
) ([]byte, error) {
	endpoint := fmt.Sprintf("%s/v1/%s/encrypt/%s", p.vaultAddr, p.mountPath, p.keyName)
	reqBody := map[string]string{
		"plaintext": base64.StdEncoding.EncodeToString(plaintextDEK),
		"context":   base64.StdEncoding.EncodeToString([]byte(tenantID)),
	}
	data, err := p.postVault(ctx, endpoint, reqBody)
	if err != nil {
		return nil, err
	}
	ct, ok := data["ciphertext"].(string)
	if !ok || ct == "" {
		return nil, errors.New("vault transit encrypt missing ciphertext")
	}
	return []byte(ct), nil
}

func (p *VaultTransitKeyProvider) UnwrapDEK(
	ctx context.Context,
	tenantID string,
	wrappedDEK []byte,
) ([]byte, error) {
	endpoint := fmt.Sprintf("%s/v1/%s/decrypt/%s", p.vaultAddr, p.mountPath, p.keyName)
	reqBody := map[string]string{
		"ciphertext": string(wrappedDEK),
		"context":    base64.StdEncoding.EncodeToString([]byte(tenantID)),
	}
	data, err := p.postVault(ctx, endpoint, reqBody)
	if err != nil {
		return nil, err
	}
	plainB64, ok := data["plaintext"].(string)
	if !ok || plainB64 == "" {
		return nil, errors.New("vault transit decrypt missing plaintext")
	}
	decoded, err := base64.StdEncoding.DecodeString(plainB64)
	if err != nil {
		return nil, fmt.Errorf("decode vault plaintext dek: %w", err)
	}
	return decoded, nil
}

func (p *VaultTransitKeyProvider) postVault(
	ctx context.Context,
	endpoint string,
	payload map[string]string,
) (map[string]any, error) {
	raw, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshal vault request: %w", err)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(raw))
	if err != nil {
		return nil, fmt.Errorf("build vault request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Vault-Token", p.vaultToken)

	resp, err := p.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("vault transit http error: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("vault transit returned status %d", resp.StatusCode)
	}
	var parsed struct {
		Data map[string]any `json:"data"`
	}
	if err := json.NewDecoder(resp.Body).Decode(&parsed); err != nil {
		return nil, fmt.Errorf("decode vault response: %w", err)
	}
	return parsed.Data, nil
}

type AwsKmsKeyProvider struct {
	keyID           string
	region          string
	accessKeyID     string
	secretAccessKey string
	endpointURL     string
	client          *http.Client
	nowFn           func() time.Time
}

func NewAwsKmsKeyProvider(
	keyID string,
	region string,
	accessKeyID string,
	secretAccessKey string,
	endpointURL string,
	client *http.Client,
) (*AwsKmsKeyProvider, error) {
	if strings.TrimSpace(keyID) == "" {
		return nil, errors.New("keyID is required for aws_kms provider")
	}
	reg := strings.TrimSpace(region)
	if reg == "" {
		reg = "eu-west-2"
	}
	ep := strings.TrimRight(strings.TrimSpace(endpointURL), "/")
	if ep == "" {
		ep = fmt.Sprintf("https://kms.%s.amazonaws.com", reg)
	}
	resolvedClient := client
	if resolvedClient == nil {
		resolvedClient = &http.Client{Timeout: 8 * time.Second}
	}
	return &AwsKmsKeyProvider{
		keyID:           strings.TrimSpace(keyID),
		region:          reg,
		accessKeyID:     strings.TrimSpace(accessKeyID),
		secretAccessKey: strings.TrimSpace(secretAccessKey),
		endpointURL:     ep,
		client:          resolvedClient,
		nowFn:           func() time.Time { return time.Now().UTC() },
	}, nil
}

func (p *AwsKmsKeyProvider) ProviderName() string {
	return "aws_kms"
}

func (p *AwsKmsKeyProvider) WrapDEK(
	ctx context.Context,
	tenantID string,
	plaintextDEK []byte,
) ([]byte, error) {
	payload := map[string]any{
		"KeyId":             p.keyID,
		"Plaintext":         base64.StdEncoding.EncodeToString(plaintextDEK),
		"EncryptionContext": map[string]string{"tenant_id": tenantID},
	}
	parsed, err := p.callKMS(ctx, "TrentService.Encrypt", payload)
	if err != nil {
		return nil, err
	}
	blobB64, ok := parsed["CiphertextBlob"].(string)
	if !ok || blobB64 == "" {
		return nil, errors.New("aws kms encrypt missing CiphertextBlob")
	}
	return base64.StdEncoding.DecodeString(blobB64)
}

func (p *AwsKmsKeyProvider) UnwrapDEK(
	ctx context.Context,
	tenantID string,
	wrappedDEK []byte,
) ([]byte, error) {
	payload := map[string]any{
		"KeyId":             p.keyID,
		"CiphertextBlob":    base64.StdEncoding.EncodeToString(wrappedDEK),
		"EncryptionContext": map[string]string{"tenant_id": tenantID},
	}
	parsed, err := p.callKMS(ctx, "TrentService.Decrypt", payload)
	if err != nil {
		return nil, err
	}
	plainB64, ok := parsed["Plaintext"].(string)
	if !ok || plainB64 == "" {
		return nil, errors.New("aws kms decrypt missing Plaintext")
	}
	return base64.StdEncoding.DecodeString(plainB64)
}

func (p *AwsKmsKeyProvider) callKMS(
	ctx context.Context,
	target string,
	payload map[string]any,
) (map[string]any, error) {
	rawBody, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshal kms payload: %w", err)
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, p.endpointURL+"/", bytes.NewReader(rawBody))
	if err != nil {
		return nil, fmt.Errorf("build kms request: %w", err)
	}

	now := p.nowFn().UTC()
	amzDate := now.Format("20060102T150405Z")
	dateStamp := now.Format("20060102")
	u, _ := url.Parse(p.endpointURL)
	host := u.Host

	sum := sha256.Sum256(rawBody)
	payloadHash := hex.EncodeToString(sum[:])

	canonicalHeaders := fmt.Sprintf(
		"content-type:application/x-amz-json-1.1\nhost:%s\nx-amz-date:%s\nx-amz-target:%s\n",
		host,
		amzDate,
		target,
	)
	signedHeaders := "content-type;host;x-amz-date;x-amz-target"
	canonicalRequest := fmt.Sprintf("POST\n/\n\n%s\n%s\n%s", canonicalHeaders, signedHeaders, payloadHash)
	creqSum := sha256.Sum256([]byte(canonicalRequest))
	scope := fmt.Sprintf("%s/%s/kms/aws4_request", dateStamp, p.region)
	stringToSign := fmt.Sprintf("AWS4-HMAC-SHA256\n%s\n%s\n%s", amzDate, scope, hex.EncodeToString(creqSum[:]))

	kDate := hmacSHA256Bytes([]byte("AWS4"+p.secretAccessKey), dateStamp)
	kRegion := hmacSHA256Bytes(kDate, p.region)
	kService := hmacSHA256Bytes(kRegion, "kms")
	kSigning := hmacSHA256Bytes(kService, "aws4_request")
	sig := hex.EncodeToString(hmacSHA256Bytes(kSigning, stringToSign))

	req.Header.Set("Content-Type", "application/x-amz-json-1.1")
	req.Header.Set("X-Amz-Date", amzDate)
	req.Header.Set("X-Amz-Target", target)
	req.Header.Set(
		"Authorization",
		fmt.Sprintf("AWS4-HMAC-SHA256 Credential=%s/%s, SignedHeaders=%s, Signature=%s", p.accessKeyID, scope, signedHeaders, sig),
	)

	resp, err := p.client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("aws kms http error: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return nil, fmt.Errorf("aws kms returned status %d", resp.StatusCode)
	}
	var out map[string]any
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		return nil, fmt.Errorf("decode kms response: %w", err)
	}
	return out, nil
}

func hmacSHA256Bytes(key []byte, msg string) []byte {
	mac := hmac.New(sha256.New, key)
	_, _ = mac.Write([]byte(msg))
	return mac.Sum(nil)
}
