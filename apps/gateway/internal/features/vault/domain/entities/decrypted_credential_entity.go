package entities

type DecryptedCredentialEntity struct {
	CredentialID    string
	TenantID        string
	Provider        string
	UpstreamBaseURL string
	AuthHeaderName  string
	AuthScheme      string
	PlaintextSecret string
}
