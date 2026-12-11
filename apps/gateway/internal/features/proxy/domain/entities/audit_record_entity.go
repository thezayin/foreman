package entities

type AuditRecordEntity struct {
	TenantID         string
	AgentID          string
	TargetSystem     string
	ToolName         string
	Decision         string
	Reason           string
	EstimatedCostUSD float64
	PayloadJSON      string
}
