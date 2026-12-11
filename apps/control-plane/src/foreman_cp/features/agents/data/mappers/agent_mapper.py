from foreman_cp.features.agents.data.dtos.agent_dtos import (
    AgentResponseDto,
    CreatedAgentResponseDto,
)
from foreman_cp.features.agents.domain.entities.agent_entity import (
    AgentEntity,
    MintedAgentEntity,
)


class AgentMapper:
    @staticmethod
    def to_response_dto(entity: AgentEntity) -> AgentResponseDto:
        return AgentResponseDto(
            id=str(entity.id),
            tenant_id=str(entity.tenant_id),
            name=entity.name,
            team_name=entity.team_name,
            description=entity.description,
            token_prefix=entity.token_prefix,
            default_credential_id=(
                str(entity.default_credential_id) if entity.default_credential_id else None
            ),
            daily_budget_usd=(
                float(entity.daily_budget_usd) if entity.daily_budget_usd is not None else None
            ),
            monthly_budget_usd=(
                float(entity.monthly_budget_usd)
                if entity.monthly_budget_usd is not None
                else None
            ),
            status=entity.status,
            last_seen_at=(
                entity.last_seen_at.isoformat().replace("+00:00", "Z")
                if entity.last_seen_at
                else None
            ),
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
            updated_at=entity.updated_at.isoformat().replace("+00:00", "Z"),
        )

    @classmethod
    def to_created_dto(cls, minted: MintedAgentEntity) -> CreatedAgentResponseDto:
        return CreatedAgentResponseDto(
            agent=cls.to_response_dto(minted.agent),
            plaintext_token=minted.plaintext_token,
        )
