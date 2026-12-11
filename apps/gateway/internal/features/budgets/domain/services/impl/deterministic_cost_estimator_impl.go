package impl

import (
	"encoding/json"
	"math"
	"strings"

	"foreman/gateway/internal/features/budgets/domain/services"
)

type DeterministicCostEstimatorImpl struct{}

func NewDeterministicCostEstimatorImpl() services.CostEstimator {
	return &DeterministicCostEstimatorImpl{}
}

func (e *DeterministicCostEstimatorImpl) EstimateRequestCostUSD(
	provider string,
	_ string,
	_ string,
	rawBody []byte,
) float64 {
	if len(rawBody) > 0 {
		var parsed map[string]any
		if err := json.Unmarshal(rawBody, &parsed); err == nil && parsed != nil {
			if explicitCost, ok := parsed["estimated_cost_usd"].(float64); ok && explicitCost >= 0 {
				return roundUSD(explicitCost)
			}
			if altCost, ok := parsed["cost_usd"].(float64); ok && altCost >= 0 {
				return roundUSD(altCost)
			}
		}
	}

	approxTokens := math.Max(1.0, float64(len(rawBody))/4.0)
	ratePer1K := 0.0020
	switch strings.ToLower(strings.TrimSpace(provider)) {
	case "openai", "anthropic":
		ratePer1K = 0.0050
	case "stripe":
		ratePer1K = 0.0010
	}

	estimated := 0.0010 + (approxTokens/1000.0)*ratePer1K
	return roundUSD(estimated)
}

func roundUSD(val float64) float64 {
	return math.Round(val*1_000_000) / 1_000_000
}
