package mappers

import (
	"time"

	"foreman/gateway/internal/features/health/data/dtos"
	"foreman/gateway/internal/features/health/domain/entities"
)

func ToHealthResponseDto(entity entities.SystemHealthEntity) dtos.HealthResponseDto {
	deps := make([]dtos.DependencyStatusDto, 0, len(entity.Dependencies))
	for _, d := range entity.Dependencies {
		deps = append(deps, dtos.DependencyStatusDto{
			Name:      d.Name,
			Healthy:   d.Healthy,
			LatencyMs: d.LatencyMs,
			Detail:    d.Detail,
		})
	}

	return dtos.HealthResponseDto{
		Service:      entity.Service,
		Status:       entity.Status,
		Region:       entity.Region,
		Dependencies: deps,
		CheckedAt:    entity.CheckedAt.Format(time.RFC3339),
	}
}
