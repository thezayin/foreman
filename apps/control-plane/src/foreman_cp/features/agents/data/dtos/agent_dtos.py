from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from foreman_cp.features.agents.domain.entities.agent_entity import AgentStatus


class CreateAgentRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    name: str = Field(min_length=1, max_length=120)
    team_name: str = Field(default="default", max_length=80)
    description: str | None = Field(default=None, max_length=500)
    default_credential_id: UUID | None = None
    daily_budget_usd: Decimal | None = Field(default=None, ge=0)
    monthly_budget_usd: Decimal | None = Field(default=None, ge=0)


class UpdateAgentStatusRequestDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    status: AgentStatus


class AgentResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: str
    tenant_id: str
    name: str
    team_name: str
    description: str | None
    token_prefix: str
    default_credential_id: str | None
    daily_budget_usd: float | None
    monthly_budget_usd: float | None
    status: AgentStatus
    last_seen_at: str | None
    created_at: str
    updated_at: str


class CreatedAgentResponseDto(BaseModel):
    model_config = ConfigDict(frozen=True)

    agent: AgentResponseDto
    plaintext_token: str
