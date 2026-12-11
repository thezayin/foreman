package repositories

import (
	"bytes"
	"context"
	"io"
	"net/http"
	"strings"
	"time"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/proxy/domain/entities"
	proxyerrors "foreman/gateway/internal/features/proxy/domain/errors"
	"foreman/gateway/internal/features/proxy/domain/repositories"
	vaultentities "foreman/gateway/internal/features/vault/domain/entities"
)

type HttpUpstreamForwarderRepositoryImpl struct {
	client *http.Client
}

func NewHttpUpstreamForwarderRepositoryImpl() repositories.UpstreamForwarderRepository {
	return &HttpUpstreamForwarderRepositoryImpl{
		client: &http.Client{
			Timeout: 60 * time.Second,
		},
	}
}

func (r *HttpUpstreamForwarderRepositoryImpl) Forward(
	ctx context.Context,
	req entities.ProxyRequestEntity,
	cred vaultentities.DecryptedCredentialEntity,
) result.Result[entities.ProxyResponseEntity] {
	targetURL := strings.TrimRight(cred.UpstreamBaseURL, "/") + req.Path
	if req.RawQuery != "" {
		targetURL += "?" + req.RawQuery
	}

	upstreamReq, err := http.NewRequestWithContext(ctx, req.Method, targetURL, bytes.NewReader(req.Body))
	if err != nil {
		return result.Failure[entities.ProxyResponseEntity](
			proxyerrors.NewUpstreamProxyError("Failed to construct upstream HTTP request", err),
		)
	}

	for key, values := range req.Headers {
		lower := strings.ToLower(key)
		if lower == "authorization" || lower == "host" || lower == "content-length" || lower == "connection" {
			continue
		}
		if strings.EqualFold(key, cred.AuthHeaderName) {
			continue
		}
		for _, val := range values {
			upstreamReq.Header.Add(key, val)
		}
	}

	authValue := cred.PlaintextSecret
	if strings.TrimSpace(cred.AuthScheme) != "" {
		authValue = strings.TrimSpace(cred.AuthScheme) + " " + cred.PlaintextSecret
	}
	upstreamReq.Header.Set(cred.AuthHeaderName, authValue)

	resp, err := r.client.Do(upstreamReq)
	if err != nil {
		return result.Failure[entities.ProxyResponseEntity](
			proxyerrors.NewUpstreamProxyError("Upstream service unreachable", err),
		)
	}
	defer func() { _ = resp.Body.Close() }()

	respBody, err := io.ReadAll(resp.Body)
	if err != nil {
		return result.Failure[entities.ProxyResponseEntity](
			proxyerrors.NewUpstreamProxyError("Failed reading upstream response", err),
		)
	}

	respHeaders := make(map[string][]string, len(resp.Header))
	for key, values := range resp.Header {
		copied := make([]string, len(values))
		copy(copied, values)
		respHeaders[key] = copied
	}

	return result.Success(entities.ProxyResponseEntity{
		StatusCode: resp.StatusCode,
		Headers:    respHeaders,
		Body:       respBody,
	})
}
