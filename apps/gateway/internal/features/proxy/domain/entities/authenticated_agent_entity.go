package entities

type AuthenticatedAgentEntity struct {
	ID                  string
	TenantID            string
	Name                string
	TeamName            string
	DefaultCredentialID *string
	DailyBudgetUSD      *float64
	MonthlyBudgetUSD    *float64
	Status              string
}
