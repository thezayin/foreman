package repositories

import (
	"testing"

	"foreman/gateway/internal/features/notifications/domain/entities"
)

func TestFilterEnabledChannels_ReturnsOnlyEnabledEntries(t *testing.T) {
	items := []cachedChannelDTO{
		{
			ID:            "ch-1",
			TenantID:      "tenant-1",
			Name:          "Enabled Slack",
			ChannelType:   "slack_webhook",
			WebhookURL:    "https://hooks.slack.com/services/T000/B000/XXX",
			SigningSecret: "",
			Enabled:       true,
		},
		{
			ID:            "ch-2",
			TenantID:      "tenant-1",
			Name:          "Paused Webhook",
			ChannelType:   "hmac_webhook",
			WebhookURL:    "https://example.com/hook",
			SigningSecret: "whsec_123",
			Enabled:       false,
		},
	}

	got := filterEnabledChannels(items)
	if len(got) != 1 {
		t.Fatalf("expected 1 enabled channel, got %d", len(got))
	}
	if got[0].ID != "ch-1" || got[0].ChannelType != entities.ChannelTypeSlackWebhook {
		t.Fatalf("unexpected channel returned: %+v", got[0])
	}
}
