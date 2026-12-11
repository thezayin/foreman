from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

AgentStatus = Literal["active", "paused", "kill_switched"]


@dataclass(frozen=True)
class AgentEntity:
    id: UUID
    tenant_id: UUID
    name: str
    team_name: str
    description: str | None
    token_hash: str
    token_prefix: str
    default_credential_id: UUID | None
    daily_budget_usd: Decimal | None
    monthly_budget_usd: Decimal | None
    status: AgentStatus
    last_seen_at: datetime | None
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class MintedAgentEntity:
    agent: AgentEntity
    plaintext_token: str
