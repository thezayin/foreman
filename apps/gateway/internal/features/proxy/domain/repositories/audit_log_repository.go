package repositories

import (
	"context"

	"foreman/gateway/internal/features/proxy/domain/entities"
)

type AuditLogRepository interface {
	RecordEvent(ctx context.Context, record entities.AuditRecordEntity) error
}
