package dtos

type CachedAgentDto struct {
	ID                  string   `json:"id"`
	TenantID            string   `json:"tenant_id"`
	Name                string   `json:"name"`
	TeamName            string   `json:"team_name"`
	DefaultCredentialID *string  `json:"default_credential_id"`
	DailyBudgetUSD      *float64 `json:"daily_budget_usd"`
	MonthlyBudgetUSD    *float64 `json:"monthly_budget_usd"`
	Status              string   `json:"status"`
}
