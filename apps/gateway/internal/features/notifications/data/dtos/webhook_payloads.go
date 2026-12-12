package dtos

import (
	"fmt"
	"strings"
	"time"

	"foreman/gateway/internal/features/notifications/domain/entities"
)

type WebhookHoldEnvelope struct {
	EventType    string         `json:"event_type"`
	TicketID     string         `json:"ticket_id"`
	TenantID     string         `json:"tenant_id"`
	AgentID      string         `json:"agent_id"`
	AgentName    string         `json:"agent_name"`
	TargetSystem string         `json:"target_system"`
	ToolName     string         `json:"tool_name"`
	HTTPMethod   string         `json:"http_method"`
	RequestPath  string         `json:"request_path"`
	Reasons      []string       `json:"reasons"`
	Summary      map[string]any `json:"summary"`
	ApprovalsURL string         `json:"approvals_url,omitempty"`
	OccurredAt   string         `json:"occurred_at"`
}

type SlackTextObject struct {
	Type  string `json:"type"`
	Text  string `json:"text"`
	Emoji bool   `json:"emoji,omitempty"`
}

type SlackButtonElement struct {
	Type  string          `json:"type"`
	Text  SlackTextObject `json:"text"`
	URL   string          `json:"url"`
	Style string          `json:"style,omitempty"`
}

type SlackBlock struct {
	Type     string               `json:"type"`
	Text     *SlackTextObject     `json:"text,omitempty"`
	Fields   []SlackTextObject    `json:"fields,omitempty"`
	Elements []SlackButtonElement `json:"elements,omitempty"`
}

type SlackWebhookPayload struct {
	Text   string       `json:"text"`
	Blocks []SlackBlock `json:"blocks"`
}

func BuildWebhookHoldEnvelope(event entities.HoldNotificationEvent) WebhookHoldEnvelope {
	reasons := event.Reasons
	if reasons == nil {
		reasons = []string{}
	}
	summary := event.Summary
	if summary == nil {
		summary = map[string]any{}
	}
	occurred := event.OccurredAt
	if occurred.IsZero() {
		occurred = time.Now().UTC()
	}

	approvalsURL := ""
	if strings.TrimSpace(event.DashboardURL) != "" {
		approvalsURL = strings.TrimRight(event.DashboardURL, "/") + "/approvals"
	}

	return WebhookHoldEnvelope{
		EventType:    "approval.hold.created",
		TicketID:     event.TicketID,
		TenantID:     event.TenantID,
		AgentID:      event.AgentID,
		AgentName:    event.AgentName,
		TargetSystem: event.TargetSystem,
		ToolName:     event.ToolName,
		HTTPMethod:   event.HTTPMethod,
		RequestPath:  event.RequestPath,
		Reasons:      reasons,
		Summary:      summary,
		ApprovalsURL: approvalsURL,
		OccurredAt:   occurred.UTC().Format(time.RFC3339),
	}
}

func BuildSlackHoldPayload(event entities.HoldNotificationEvent) SlackWebhookPayload {
	agentDisplay := event.AgentName
	if strings.TrimSpace(agentDisplay) == "" {
		agentDisplay = event.AgentID
	}
	reasonText := strings.Join(event.Reasons, "; ")
	if strings.TrimSpace(reasonText) == "" {
		reasonText = "Policy HOLD rule triggered"
	}

	fallback := fmt.Sprintf(
		"Foreman Approval Required: %s requested %s (%s)",
		agentDisplay,
		event.ToolName,
		reasonText,
	)

	blocks := []SlackBlock{
		{
			Type: "header",
			Text: &SlackTextObject{
				Type:  "plain_text",
				Text:  "Approval Required: Agent Action Held",
				Emoji: true,
			},
		},
		{
			Type: "section",
			Fields: []SlackTextObject{
				{
					Type: "mrkdwn",
					Text: fmt.Sprintf("*Agent:*\n%s", agentDisplay),
				},
				{
					Type: "mrkdwn",
					Text: fmt.Sprintf("*Target System:*\n%s", event.TargetSystem),
				},
				{
					Type: "mrkdwn",
					Text: fmt.Sprintf("*Action:*\n`%s` (`%s %s`)", event.ToolName, event.HTTPMethod, event.RequestPath),
				},
				{
					Type: "mrkdwn",
					Text: fmt.Sprintf("*Ticket ID:*\n`%s`", event.TicketID),
				},
			},
		},
		{
			Type: "section",
			Text: &SlackTextObject{
				Type: "mrkdwn",
				Text: fmt.Sprintf("*Policy Trigger:*\n%s", reasonText),
			},
		},
	}

	if strings.TrimSpace(event.DashboardURL) != "" {
		approvalsURL := strings.TrimRight(event.DashboardURL, "/") + "/approvals"
		blocks = append(blocks, SlackBlock{
			Type: "actions",
			Elements: []SlackButtonElement{
				{
					Type: "button",
					Text: SlackTextObject{
						Type:  "plain_text",
						Text:  "Review in Foreman",
						Emoji: true,
					},
					URL:   approvalsURL,
					Style: "primary",
				},
			},
		})
	}

	return SlackWebhookPayload{
		Text:   fallback,
		Blocks: blocks,
	}
}
