from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from foreman_cp.core.result.result import Result
from foreman_cp.features.agents.domain.entities.agent_entity import MintedAgentEntity


@dataclass(frozen=True)
class RegisterAgentInput:
    tenant_id: UUID
    name: str
    team_name: str
    description: str | None
    default_credential_id: UUID | None
    daily_budget_usd: Decimal | None
    monthly_budget_usd: Decimal | None


class RegisterAgentUseCase(ABC):
    @abstractmethod
    async def execute(self, command: RegisterAgentInput) -> Result[MintedAgentEntity]:
        raise NotImplementedError
