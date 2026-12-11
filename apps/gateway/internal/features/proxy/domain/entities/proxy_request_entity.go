package entities

type ProxyRequestEntity struct {
	BearerToken    string
	IdempotencyKey string
	Method         string
	Path           string
	RawQuery       string
	Headers        map[string][]string
	Body           []byte
}
