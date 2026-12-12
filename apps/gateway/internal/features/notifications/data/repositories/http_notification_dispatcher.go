package repositories

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"foreman/gateway/internal/features/notifications/data/dtos"
	"foreman/gateway/internal/features/notifications/domain/entities"
)

const (
	defaultDispatchTimeout = 8 * time.Second
	maxResponseDrainBytes  = 4096
)

type HTTPNotificationDispatcher struct {
	client *http.Client
	logger *slog.Logger
	nowFn  func() time.Time
}

func NewHTTPNotificationDispatcher(client *http.Client, logger *slog.Logger) *HTTPNotificationDispatcher {
	resolvedClient := client
	if resolvedClient == nil {
		resolvedClient = &http.Client{Timeout: defaultDispatchTimeout}
	}
	resolvedLogger := logger
	if resolvedLogger == nil {
		resolvedLogger = slog.Default()
	}
	return &HTTPNotificationDispatcher{
		client: resolvedClient,
		logger: resolvedLogger,
		nowFn:  func() time.Time { return time.Now().UTC() },
	}
}

func ComputeHMACSignature(secret string, timestampUnix int64, payload []byte) string {
	mac := hmac.New(sha256.New, []byte(secret))
	_, _ = mac.Write([]byte(strconv.FormatInt(timestampUnix, 10)))
	_, _ = mac.Write([]byte("."))
	_, _ = mac.Write(payload)
	digest := hex.EncodeToString(mac.Sum(nil))
	return fmt.Sprintf("t=%d,v1=%s", timestampUnix, digest)
}

func (d *HTTPNotificationDispatcher) DispatchHoldEvent(
	ctx context.Context,
	channels []entities.NotificationChannel,
	event entities.HoldNotificationEvent,
) error {
	var errs []error
	for _, channel := range channels {
		if !channel.Enabled || strings.TrimSpace(channel.WebhookURL) == "" {
			continue
		}
		if err := d.sendToChannel(ctx, channel, event); err != nil {
			errs = append(errs, fmt.Errorf("channel %s (%s): %w", channel.Name, channel.ChannelType, err))
		}
	}
	return errors.Join(errs...)
}

func (d *HTTPNotificationDispatcher) DispatchHoldEventAsync(
	channels []entities.NotificationChannel,
	event entities.HoldNotificationEvent,
) {
	if len(channels) == 0 {
		return
	}
	cloned := make([]entities.NotificationChannel, len(channels))
	copy(cloned, channels)

	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), defaultDispatchTimeout)
		defer cancel()

		if err := d.DispatchHoldEvent(ctx, cloned, event); err != nil {
			d.logger.Warn(
				"hold notification dispatch failed",
				slog.String("ticket_id", event.TicketID),
				slog.String("tenant_id", event.TenantID),
				slog.Any("error", err),
			)
		}
	}()
}

func (d *HTTPNotificationDispatcher) sendToChannel(
	ctx context.Context,
	channel entities.NotificationChannel,
	event entities.HoldNotificationEvent,
) error {
	var rawBody []byte
	var err error

	switch channel.ChannelType {
	case entities.ChannelTypeSlackWebhook:
		rawBody, err = json.Marshal(dtos.BuildSlackHoldPayload(event))
	case entities.ChannelTypeHMACWebhook:
		rawBody, err = json.Marshal(dtos.BuildWebhookHoldEnvelope(event))
	default:
		return fmt.Errorf("unsupported channel type %q", channel.ChannelType)
	}
	if err != nil {
		return fmt.Errorf("marshal notification payload: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, channel.WebhookURL, bytes.NewReader(rawBody))
	if err != nil {
		return fmt.Errorf("build webhook request: %w", err)
	}

	ts := d.nowFn().Unix()
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "Foreman-Gateway-Notifier/1.0")
	req.Header.Set("X-Foreman-Event", "approval.hold.created")
	req.Header.Set("X-Foreman-Delivery", event.TicketID)
	req.Header.Set("X-Foreman-Timestamp", strconv.FormatInt(ts, 10))

	if strings.TrimSpace(channel.SigningSecret) != "" {
		req.Header.Set("X-Foreman-Signature", ComputeHMACSignature(channel.SigningSecret, ts, rawBody))
	}

	resp, err := d.client.Do(req)
	if err != nil {
		return fmt.Errorf("send webhook request: %w", err)
	}
	defer func() {
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, maxResponseDrainBytes))
		_ = resp.Body.Close()
	}()

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return fmt.Errorf("unexpected webhook status %d", resp.StatusCode)
	}
	return nil
}
