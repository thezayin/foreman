package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/proxy/domain/entities"
)

type AgentAuthRepository interface {
	FindByTokenHash(
		ctx context.Context,
		tokenHash string,
	) result.Result[entities.AuthenticatedAgentEntity]
}
