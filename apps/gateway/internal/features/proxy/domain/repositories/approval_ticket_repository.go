package repositories

import (
	"context"

	"foreman/gateway/internal/core/result"
	"foreman/gateway/internal/features/proxy/domain/entities"
)

type ApprovalTicketRepository interface {
	CreatePendingTicket(
		ctx context.Context,
		ticket entities.CreateApprovalTicketInput,
	) result.Result[string]
}
