package usecases

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/proxy/domain/entities"
)

type ProxyAgentRequestUseCase interface {
	Execute(
		ctx context.Context,
		req entities.ProxyRequestEntity,
	) result.Result[entities.ProxyResponseEntity]
}
