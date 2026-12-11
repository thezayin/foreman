from abc import ABC, abstractmethod
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.budgets.domain.entities.budget_entities import TenantSpendOverviewEntity


class GetSpendOverviewUseCase(ABC):
    @abstractmethod
    async def execute(self, tenant_id: UUID) -> Result[TenantSpendOverviewEntity]:
        raise NotImplementedError
