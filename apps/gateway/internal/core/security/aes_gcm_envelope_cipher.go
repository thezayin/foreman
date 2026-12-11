package security

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
)

type AesGcmEnvelopeCipher struct {
	masterKey []byte
}

func NewAesGcmEnvelopeCipher(masterKeyB64 string) (*AesGcmEnvelopeCipher, error) {
	rawKey, err := base64.StdEncoding.DecodeString(masterKeyB64)
	if err != nil {
		return nil, fmt.Errorf("decode master key: %w", err)
	}
	if len(rawKey) != 32 {
		return nil, errors.New("master key must decode to 32 bytes")
	}
	return &AesGcmEnvelopeCipher{masterKey: rawKey}, nil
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

	dekIV := make([]byte, 12)
	if _, err := io.ReadFull(rand.Reader, dekIV); err != nil {
		return nil, nil, nil, fmt.Errorf("generate dek iv: %w", err)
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

	masterBlock, err := aes.NewCipher(c.masterKey)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("init master cipher: %w", err)
	}
	masterGCM, err := cipher.NewGCM(masterBlock)
	if err != nil {
		return nil, nil, nil, fmt.Errorf("init master gcm: %w", err)
	}
	wrappedBody := masterGCM.Seal(nil, dekIV, dek, aad)
	wrappedDEK := append(dekIV, wrappedBody...)

	return encryptedSecret, wrappedDEK, secretIV, nil
}

func (c *AesGcmEnvelopeCipher) Decrypt(
	tenantID string,
	encryptedSecret []byte,
	wrappedDEK []byte,
	iv []byte,
) (string, error) {
	if len(wrappedDEK) < 28 {
		return "", errors.New("wrapped DEK payload is too short")
	}

	aad := []byte(tenantID)
	dekNonce := wrappedDEK[:12]
	dekCiphertext := wrappedDEK[12:]

	masterBlock, err := aes.NewCipher(c.masterKey)
	if err != nil {
		return "", fmt.Errorf("init master cipher: %w", err)
	}
	masterGCM, err := cipher.NewGCM(masterBlock)
	if err != nil {
		return "", fmt.Errorf("init master gcm: %w", err)
	}

	dek, err := masterGCM.Open(nil, dekNonce, dekCiphertext, aad)
	if err != nil {
		return "", fmt.Errorf("unwrap dek: %w", err)
	}

	dekBlock, err := aes.NewCipher(dek)
	if err != nil {
		return "", fmt.Errorf("init dek cipher: %w", err)
	}
	dekGCM, err := cipher.NewGCM(dekBlock)
	if err != nil {
		return "", fmt.Errorf("init dek gcm: %w", err)
	}

	plaintextBytes, err := dekGCM.Open(nil, iv, encryptedSecret, aad)
	if err != nil {
		return "", fmt.Errorf("decrypt secret: %w", err)
	}

	return string(plaintextBytes), nil
}
