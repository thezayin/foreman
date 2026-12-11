package entities

type BudgetCheckInput struct {
	TenantID         string
	AgentID          string
	Provider         string
	ToolName         string
	Path             string
	RawBody          []byte
	DailyBudgetUSD   *float64
	MonthlyBudgetUSD *float64
}

type BudgetCheckResult struct {
	Allowed          bool
	EstimatedCostUSD float64
	DailySpentUSD    float64
	DailyLimitUSD    *float64
	MonthlySpentUSD  float64
	MonthlyLimitUSD  *float64
	BlockReason      string
}
