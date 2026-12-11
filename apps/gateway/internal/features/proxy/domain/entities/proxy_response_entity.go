package entities

type ProxyResponseEntity struct {
	StatusCode int
	Headers    map[string][]string
	Body       []byte
}
