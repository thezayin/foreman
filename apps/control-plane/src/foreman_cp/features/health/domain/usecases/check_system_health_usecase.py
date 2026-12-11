from abc import ABC, abstractmethod

from foreman_cp.core.result.result import Result
from foreman_cp.features.health.domain.entities.system_health_entity import SystemHealthEntity


class CheckSystemHealthUseCase(ABC):
    @abstractmethod
    async def execute(self) -> Result[SystemHealthEntity]:
        raise NotImplementedError
