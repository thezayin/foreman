package entities

type CreateApprovalTicketInput struct {
	TenantID          string
	AgentID           string
	PolicyID          *string
	CredentialID      string
	IdempotencyKey    string
	TargetSystem      string
	ToolName          string
	HTTPMethod        string
	RequestPath       string
	RawQuery          string
	RawRequestPayload string
	SummaryJSON       string
}
