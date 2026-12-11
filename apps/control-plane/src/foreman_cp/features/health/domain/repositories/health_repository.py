from abc import ABC, abstractmethod

from foreman_cp.core.result.result import Result
from foreman_cp.features.health.domain.entities.system_health_entity import DependencyStatus


class HealthRepository(ABC):
    @abstractmethod
    async def check_dependencies(self) -> Result[list[DependencyStatus]]:
        raise NotImplementedError
