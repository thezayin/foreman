package repositories

import (
	"context"

	"foreman/gateway/internal/features/notifications/domain/entities"
)

type NotificationDispatcher interface {
	DispatchHoldEvent(
		ctx context.Context,
		channels []entities.NotificationChannel,
		event entities.HoldNotificationEvent,
	) error
	DispatchHoldEventAsync(
		channels []entities.NotificationChannel,
		event entities.HoldNotificationEvent,
	)
}
