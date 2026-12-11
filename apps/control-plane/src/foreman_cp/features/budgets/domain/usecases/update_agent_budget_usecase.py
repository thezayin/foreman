from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.budgets.domain.entities.budget_entities import AgentBudgetSummaryEntity


@dataclass(frozen=True)
class UpdateAgentBudgetInput:
    tenant_id: UUID
    agent_id: UUID
    daily_budget_usd: Decimal | None
    monthly_budget_usd: Decimal | None


class UpdateAgentBudgetUseCase(ABC):
    @abstractmethod
    async def execute(self, command: UpdateAgentBudgetInput) -> Result[AgentBudgetSummaryEntity]:
        raise NotImplementedError
