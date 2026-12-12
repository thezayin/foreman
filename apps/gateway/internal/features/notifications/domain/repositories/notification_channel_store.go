package repositories

import (
	"context"

	"foreman/gateway/internal/features/notifications/domain/entities"
)

type NotificationChannelStore interface {
	ListEnabledChannels(ctx context.Context, tenantID string) ([]entities.NotificationChannel, error)
}
