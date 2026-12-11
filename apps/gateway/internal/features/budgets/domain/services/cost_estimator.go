package services

type CostEstimator interface {
	EstimateRequestCostUSD(provider string, toolName string, path string, rawBody []byte) float64
}
