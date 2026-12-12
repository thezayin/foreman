package security

import (
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"fmt"
	"io"
)

type AesGcmEnvelopeCipher struct {
	provider KeyWrappingProvider
}

func NewAesGcmEnvelopeCipher(masterKeyB64 string) (*AesGcmEnvelopeCipher, error) {
	localProvider, err := NewLocalMasterKeyProvider(masterKeyB64)
	if err != nil {
		return nil, err
	}
	return &AesGcmEnvelopeCipher{provider: localProvider}, nil
}

func NewProviderEnvelopeCipher(provider KeyWrappingProvider) *AesGcmEnvelopeCipher {
	return &AesGcmEnvelopeCipher{provider: provider}
}

func (c *AesGcmEnvelopeCipher) ProviderName() string {
	return c.provider.ProviderName()
}

func (c *AesGcmEnvelopeCipher) Encrypt(
	tenantID string,
	plaintext string,
) ([]byte, []byte, []byte, error) {
	aad := []byte(tenantID)
	dek := make([]byte, 32)
	if _, err := io.ReadFull(rand.Reader, dek); err != nil {
		return nil, nil, nil, fmt.Errorf("generate dek: %w", err)
	}

	secretIV := make([]byte, 12)
	if _, err := io.ReadFull(rand.Reader, secretIV); err != nil {
		return nil, nil, nil, fmt.Errorf("generate secret iv: %w", err)
	}

	dekBlock, err := aes.NewCipher(dek)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("init dek cipher: %w", err)
	}
	dekGCM, err := cipher.NewGCM(dekBlock)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("init dek gcm: %w", err)
	}
	encryptedSecret := dekGCM.Seal(nil, secretIV, []byte(plaintext), aad)

	wrappedDEK, err := c.provider.WrapDEK(context.Background(), tenantID, dek)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("wrap dek via %s: %w", c.provider.ProviderName(), err)
	}

	return encryptedSecret, wrappedDEK, secretIV, nil
}

func (c *AesGcmEnvelopeCipher) Decrypt(
	tenantID string,
	encryptedSecret []byte,
	wrappedDEK []byte,
	iv []byte,
) (string, error) {
	dek, err := c.provider.UnwrapDEK(context.Background(), tenantID, wrappedDEK)
	if err != nil {
		return "", err
	}

	dekBlock, err := aes.NewCipher(dek)
	if err != nil {
		return "", fmt.Errorf("init dek cipher: %w", err)
	}
	dekGCM, err := cipher.NewGCM(dekBlock)
	if err != nil {
		return "", fmt.Errorf("init dek gcm: %w", err)
	}

	plaintextBytes, err := dekGCM.Open(nil, iv, encryptedSecret, []byte(tenantID))
	if err != nil {
		return "", fmt.Errorf("decrypt secret: %w", err)
	}

	return string(plaintextBytes), nil
}
