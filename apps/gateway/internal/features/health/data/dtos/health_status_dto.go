package dtos

type DependencyStatusDto struct {
	Name      string `json:"name"`
	Healthy   bool   `json:"healthy"`
	LatencyMs int64  `json:"latency_ms"`
	Detail    string `json:"detail"`
}

type HealthResponseDto struct {
	Service      string                `json:"service"`
	Status       string                `json:"status"`
	Region       string                `json:"region"`
	Dependencies []DependencyStatusDto `json:"dependencies"`
	CheckedAt    string                `json:"checked_at"`
}
