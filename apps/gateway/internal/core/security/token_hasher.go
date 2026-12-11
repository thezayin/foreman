package security

type TokenHasher interface {
	HashToken(plaintextToken string) string
}
