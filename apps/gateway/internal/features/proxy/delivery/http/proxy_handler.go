package http

import (
	"encoding/json"
	"io"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"

	"foreman/gateway/internal/features/proxy/data/dtos"
	"foreman/gateway/internal/features/proxy/domain/entities"
	"foreman/gateway/internal/features/proxy/domain/usecases"
)

type ProxyHandler struct {
	proxyUseCase usecases.ProxyAgentRequestUseCase
}

func NewProxyHandler(proxyUseCase usecases.ProxyAgentRequestUseCase) *ProxyHandler {
	return &ProxyHandler{proxyUseCase: proxyUseCase}
}

func (h *ProxyHandler) RegisterRoutes(r chi.Router) {
	r.HandleFunc("/v1/*", h.HandleProxy)
	r.HandleFunc("/mcp", h.HandleProxy)
	r.HandleFunc("/mcp/*", h.HandleProxy)
}

func (h *ProxyHandler) HandleProxy(w http.ResponseWriter, r *http.Request) {
	authHeader := r.Header.Get("Authorization")
	bearerToken := ""
	if strings.HasPrefix(strings.ToLower(authHeader), "bearer ") {
		bearerToken = strings.TrimSpace(authHeader[7:])
	}

	bodyBytes, err := io.ReadAll(r.Body)
	if err != nil {
		h.writeError(w, http.StatusBadRequest, "INVALID_REQUEST_BODY", "Unable to read request body")
		return
	}

	headers := make(map[string][]string, len(r.Header))
	for k, vals := range r.Header {
		copied := make([]string, len(vals))
		copy(copied, vals)
		headers[k] = copied
	}

	res := h.proxyUseCase.Execute(r.Context(), entities.ProxyRequestEntity{
		BearerToken:    bearerToken,
		IdempotencyKey: r.Header.Get("X-Idempotency-Key"),
		Method:         r.Method,
		Path:           r.URL.Path,
		RawQuery:       r.URL.RawQuery,
		Headers:        headers,
		Body:           bodyBytes,
	})

	if !res.IsSuccess {
		statusCode := http.StatusBadGateway
		switch res.Err.Code {
		case "UNAUTHORIZED_AGENT":
			statusCode = http.StatusUnauthorized
		case "AGENT_BLOCKED", "MISSING_CREDENTIAL_BINDING", "POLICY_VIOLATION":
			statusCode = http.StatusForbidden
		case "POLICY_HOLD_REQUIRED":
			statusCode = http.StatusAccepted
		case "BUDGET_EXCEEDED":
			statusCode = http.StatusTooManyRequests
		}
		h.writeError(w, statusCode, res.Err.Code, res.Err.Message)
		return
	}

	for k, vals := range res.Value.Headers {
		if strings.EqualFold(k, "Content-Length") || strings.EqualFold(k, "Transfer-Encoding") {
			continue
		}
		for _, v := range vals {
			w.Header().Add(k, v)
		}
	}

	w.WriteHeader(res.Value.StatusCode)
	_, _ = w.Write(res.Value.Body)
}

func (h *ProxyHandler) writeError(w http.ResponseWriter, statusCode int, code string, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	_ = json.NewEncoder(w).Encode(dtos.ProxyErrorResponseDto{
		Error: dtos.ProxyErrorBodyDto{
			Code:    code,
			Message: message,
		},
	})
}
