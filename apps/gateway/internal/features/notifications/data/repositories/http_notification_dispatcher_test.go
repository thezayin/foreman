package repositories

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"foreman/gateway/internal/features/notifications/data/dtos"
	"foreman/gateway/internal/features/notifications/domain/entities"
)

func TestDispatchHoldEvent_SlackBlockKit(t *testing.T) {
	var received dtos.SlackWebhookPayload
	var eventHeader string

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		eventHeader = r.Header.Get("X-Foreman-Event")
		body, err := io.ReadAll(r.Body)
		if err != nil {
			t.Fatalf("read body: %v", err)
		}
		if err := json.Unmarshal(body, &received); err != nil {
			t.Fatalf("unmarshal slack payload: %v", err)
		}
		w.WriteHeader(http.StatusOK)
	}))
	defer srv.Close()

	dispatcher := NewHTTPNotificationDispatcher(srv.Client(), slog.New(slog.NewTextHandler(io.Discard, nil)))
	channels := []entities.NotificationChannel{
		{
			ID:          "ch-1",
			TenantID:    "tenant-1",
			Name:        "Ops Slack",
			ChannelType: entities.ChannelTypeSlackWebhook,
			WebhookURL:  srv.URL,
			Enabled:     true,
		},
	}
	event := entities.HoldNotificationEvent{
		TicketID:     "b186e68a-ac7e-4568-8289-259df06b7323",
		TenantID:     "tenant-1",
		AgentID:      "agent-1",
		AgentName:    "stripe-treasury-bot",
		TargetSystem: "stripe",
		ToolName:     "create_payout",
		HTTPMethod:   "POST",
		RequestPath:  "/v1/payouts",
		Reasons:      []string{"HOLD rule triggered: amount exceeds 5000"},
		Summary:      map[string]any{"amount": 6200},
		DashboardURL: "http://localhost:3000",
		OccurredAt:   time.Date(2026, 12, 12, 7, 0, 0, 0, time.UTC),
	}

	if err := dispatcher.DispatchHoldEvent(context.Background(), channels, event); err != nil {
		t.Fatalf("DispatchHoldEvent returned unexpected error: %v", err)
	}

	if eventHeader != "approval.hold.created" {
		t.Fatalf("expected X-Foreman-Event approval.hold.created, got %q", eventHeader)
	}
	if len(received.Blocks) != 4 {
		t.Fatalf("expected 4 Slack blocks (header, fields, reason, actions), got %d", len(received.Blocks))
	}
	if received.Blocks[3].Elements[0].URL != "http://localhost:3000/approvals" {
		t.Fatalf("expected button URL http://localhost:3000/approvals, got %q", received.Blocks[3].Elements[0].URL)
	}
}

func TestDispatchHoldEvent_HMACSignedWebhook(t *testing.T) {
	const secret = "whsec_test_signing_key_999"
	var rawBody []byte
	var sigHeader string
	var tsHeader string

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		sigHeader = r.Header.Get("X-Foreman-Signature")
		tsHeader = r.Header.Get("X-Foreman-Timestamp")
		var err error
		rawBody, err = io.ReadAll(r.Body)
		if err != nil {
			t.Fatalf("read body: %v", err)
		}
		w.WriteHeader(http.StatusAccepted)
	}))
	defer srv.Close()

	dispatcher := NewHTTPNotificationDispatcher(srv.Client(), slog.New(slog.NewTextHandler(io.Discard, nil)))
	fixedTime := time.Date(2026, 12, 12, 7, 5, 0, 0, time.UTC)
	dispatcher.nowFn = func() time.Time { return fixedTime }

	channels := []entities.NotificationChannel{
		{
			ID:            "ch-2",
			TenantID:      "tenant-1",
			Name:          "PagerDuty Bridge",
			ChannelType:   entities.ChannelTypeHMACWebhook,
			WebhookURL:    srv.URL,
			SigningSecret: secret,
			Enabled:       true,
		},
		{
			ID:          "ch-disabled",
			TenantID:    "tenant-1",
			Name:        "Disabled Webhook",
			ChannelType: entities.ChannelTypeHMACWebhook,
			WebhookURL:  "http://127.0.0.1:1/unreachable",
			Enabled:     false,
		},
	}
	event := entities.HoldNotificationEvent{
		TicketID:     "11111111-2222-3333-4444-555555555555",
		TenantID:     "tenant-1",
		AgentID:      "agent-1",
		AgentName:    "treasury-bot",
		TargetSystem: "stripe",
		ToolName:     "create_payout",
		HTTPMethod:   "POST",
		RequestPath:  "/v1/payouts",
		Reasons:      []string{"amount exceeds 5000"},
		Summary:      map[string]any{"amount": 6200},
		OccurredAt:   fixedTime,
	}

	if err := dispatcher.DispatchHoldEvent(context.Background(), channels, event); err != nil {
		t.Fatalf("DispatchHoldEvent returned unexpected error: %v", err)
	}

	ts, err := strconv.ParseInt(tsHeader, 10, 64)
	if err != nil {
		t.Fatalf("parse timestamp header: %v", err)
	}
	expectedSig := ComputeHMACSignature(secret, ts, rawBody)
	if sigHeader != expectedSig {
		t.Fatalf("signature mismatch: got %q, want %q", sigHeader, expectedSig)
	}

	var envelope dtos.WebhookHoldEnvelope
	if err := json.Unmarshal(rawBody, &envelope); err != nil {
		t.Fatalf("unmarshal envelope: %v", err)
	}
	if envelope.TicketID != event.TicketID || !strings.Contains(envelope.Reasons[0], "5000") {
		t.Fatalf("unexpected envelope contents: %+v", envelope)
	}
}

func TestDispatchHoldEventAsync_DeliversWithoutBlocking(t *testing.T) {
	var hits atomic.Int32
	done := make(chan struct{})

	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		if hits.Add(1) == 1 {
			close(done)
		}
		w.WriteHeader(http.StatusOK)
	}))
	defer srv.Close()

	dispatcher := NewHTTPNotificationDispatcher(srv.Client(), slog.New(slog.NewTextHandler(io.Discard, nil)))
	channels := []entities.NotificationChannel{
		{
			ID:          "ch-async",
			TenantID:    "tenant-1",
			Name:        "Async Slack",
			ChannelType: entities.ChannelTypeSlackWebhook,
			WebhookURL:  srv.URL,
			Enabled:     true,
		},
	}

	dispatcher.DispatchHoldEventAsync(channels, entities.HoldNotificationEvent{
		TicketID:     "22222222-3333-4444-5555-666666666666",
		TenantID:     "tenant-1",
		AgentID:      "agent-1",
		TargetSystem: "stripe",
		ToolName:     "create_payout",
		HTTPMethod:   "POST",
		RequestPath:  "/v1/payouts",
	})

	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("timed out waiting for async notification delivery")
	}
}
