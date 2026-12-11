package security

import (
	"crypto/sha256"
	"encoding/hex"
)

type Sha256TokenHasher struct{}

func NewSha256TokenHasher() *Sha256TokenHasher {
	return &Sha256TokenHasher{}
}

func (h *Sha256TokenHasher) HashToken(plaintextToken string) string {
	sum := sha256.Sum256([]byte(plaintextToken))
	return hex.EncodeToString(sum[:])
}
