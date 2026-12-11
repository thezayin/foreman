package entities

type CreateApprovalTicketInput struct {
	TenantID          string
	AgentID           string
	PolicyID          *string
	IdempotencyKey    string
	TargetSystem      string
	ToolName          string
	RawRequestPayload string
	SummaryJSON       string
}
