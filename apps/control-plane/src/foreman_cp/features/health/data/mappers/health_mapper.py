from foreman_cp.features.health.data.dtos.health_status_dto import (
    DependencyStatusDto,
    HealthResponseDto,
)
from foreman_cp.features.health.domain.entities.system_health_entity import SystemHealthEntity


class HealthMapper:
    @staticmethod
    def to_response_dto(entity: SystemHealthEntity) -> HealthResponseDto:
        return HealthResponseDto(
            service=entity.service,
            status=entity.status,
            region=entity.region,
            dependencies=[
                DependencyStatusDto(
                    name=dep.name,
                    healthy=dep.healthy,
                    latency_ms=dep.latency_ms,
                    detail=dep.detail,
                )
                for dep in entity.dependencies
            ],
            checked_at=entity.checked_at.isoformat().replace("+00:00", "Z"),
        )
