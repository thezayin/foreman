from datetime import UTC, datetime

from foreman_cp.core.result.result import Failure, Result, Success
from foreman_cp.features.health.domain.entities.system_health_entity import SystemHealthEntity
from foreman_cp.features.health.domain.repositories.health_repository import HealthRepository
from foreman_cp.features.health.domain.usecases.check_system_health_usecase import (
    CheckSystemHealthUseCase,
)


class CheckSystemHealthUseCaseImpl(CheckSystemHealthUseCase):
    def __init__(self, repository: HealthRepository, region: str) -> None:
        self._repository = repository
        self._region = region

    async def execute(self) -> Result[SystemHealthEntity]:
        deps_result = await self._repository.check_dependencies()
        if isinstance(deps_result, Failure):
            return deps_result

        overall_status = (
            "healthy" if all(dep.healthy for dep in deps_result.value) else "degraded"
        )

        entity = SystemHealthEntity(
            service="foreman-control-plane",
            status=overall_status,
            region=self._region,
            dependencies=deps_result.value,
            checked_at=datetime.now(UTC),
        )
        return Success(entity)
