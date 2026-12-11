package dtos

type ProxyErrorBodyDto struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type ProxyErrorResponseDto struct {
	Error ProxyErrorBodyDto `json:"error"`
}
