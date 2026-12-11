package security

type EnvelopeCipher interface {
	Encrypt(tenantID string, plaintext string) (encryptedSecret []byte, wrappedDEK []byte, iv []byte, err error)
	Decrypt(tenantID string, encryptedSecret []byte, wrappedDEK []byte, iv []byte) (string, error)
}
