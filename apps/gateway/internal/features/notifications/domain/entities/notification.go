package entities

import "time"

type ChannelType string

const (
	ChannelTypeSlackWebhook ChannelType = "slack_webhook"
	ChannelTypeHMACWebhook  ChannelType = "hmac_webhook"
)

type NotificationChannel struct {
	ID            string
	TenantID      string
	Name          string
	ChannelType   ChannelType
	WebhookURL    string
	SigningSecret string
	Enabled       bool
}

type HoldNotificationEvent struct {
	TicketID     string
	TenantID     string
	AgentID      string
	AgentName    string
	TargetSystem string
	ToolName     string
	HTTPMethod   string
	RequestPath  string
	Reasons      []string
	Summary      map[string]any
	DashboardURL string
	OccurredAt   time.Time
}
