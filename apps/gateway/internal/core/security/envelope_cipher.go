package security

type EnvelopeCipher interface {
	Decrypt(tenantID string, encryptedSecret []byte, wrappedDEK []byte, iv []byte) (string, error)
}
