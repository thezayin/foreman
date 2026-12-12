package repositories

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"

	"foreman/gateway/internal/features/notifications/domain/entities"
)

const notificationCacheTTL = 5 * time.Minute

type cachedChannelDTO struct {
	ID            string `json:"id"`
	TenantID      string `json:"tenant_id"`
	Name          string `json:"name"`
	ChannelType   string `json:"channel_type"`
	WebhookURL    string `json:"webhook_url"`
	SigningSecret string `json:"signing_secret"`
	Enabled       bool   `json:"enabled"`
}

type CachedNotificationChannelStore struct {
	pgPool      *pgxpool.Pool
	redisClient *redis.Client
}

func NewCachedNotificationChannelStore(
	pgPool *pgxpool.Pool,
	redisClient *redis.Client,
) *CachedNotificationChannelStore {
	return &CachedNotificationChannelStore{
		pgPool:      pgPool,
		redisClient: redisClient,
	}
}

func (s *CachedNotificationChannelStore) ListEnabledChannels(
	ctx context.Context,
	tenantID string,
) ([]entities.NotificationChannel, error) {
	cacheKey := "foreman:tenant:" + tenantID + ":notification_channels"

	if s.redisClient != nil {
		if cachedRaw, err := s.redisClient.Get(ctx, cacheKey).Result(); err == nil && cachedRaw != "" {
			var cachedItems []cachedChannelDTO
			if unmarshalErr := json.Unmarshal([]byte(cachedRaw), &cachedItems); unmarshalErr == nil {
				return filterEnabledChannels(cachedItems), nil
			}
		}
	}

	if s.pgPool == nil {
		return nil, fmt.Errorf("postgres pool is not configured")
	}

	tx, err := s.pgPool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin notification channels tx: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if _, err := tx.Exec(ctx, "SELECT set_config('app.current_tenant_id', $1, true)", tenantID); err != nil {
		return nil, fmt.Errorf("set tenant session context: %w", err)
	}

	rows, err := tx.Query(ctx, `
		SELECT id::text,
		       tenant_id::text,
		       name,
		       channel_type,
		       webhook_url,
		       signing_secret,
		       enabled
		FROM notification_channels
		ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("query notification channels: %w", err)
	}
	defer rows.Close()

	var allItems []cachedChannelDTO
	for rows.Next() {
		var item cachedChannelDTO
		if scanErr := rows.Scan(
			&item.ID,
			&item.TenantID,
			&item.Name,
			&item.ChannelType,
			&item.WebhookURL,
			&item.SigningSecret,
			&item.Enabled,
		); scanErr != nil {
			return nil, fmt.Errorf("scan notification channel row: %w", scanErr)
		}
		allItems = append(allItems, item)
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit notification channels tx: %w", err)
	}

	if s.redisClient != nil {
		if encoded, marshalErr := json.Marshal(allItems); marshalErr == nil {
			_ = s.redisClient.Set(ctx, cacheKey, encoded, notificationCacheTTL).Err()
		}
	}

	return filterEnabledChannels(allItems), nil
}

func filterEnabledChannels(items []cachedChannelDTO) []entities.NotificationChannel {
	enabled := make([]entities.NotificationChannel, 0, len(items))
	for _, item := range items {
		if !item.Enabled {
			continue
		}
		enabled = append(enabled, entities.NotificationChannel{
			ID:            item.ID,
			TenantID:      item.TenantID,
			Name:          item.Name,
			ChannelType:   entities.ChannelType(item.ChannelType),
			WebhookURL:    item.WebhookURL,
			SigningSecret: item.SigningSecret,
			Enabled:       item.Enabled,
		})
	}
	return enabled
}
