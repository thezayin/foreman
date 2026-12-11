from foreman_cp.features.policies.data.dtos.policy_dtos import (
    PolicyResponseDto,
    PolicyRuleClauseDto,
    PolicySimulationResponseDto,
    PolicyVersionResponseDto,
)
from foreman_cp.features.policies.domain.entities.policy_entities import (
    PolicyEntity,
    PolicyRuleClause,
    PolicySimulationResult,
    PolicyVersionEntity,
)


class PolicyMapper:
    @staticmethod
    def to_clause_entity(dto: PolicyRuleClauseDto) -> PolicyRuleClause:
        return PolicyRuleClause(
            effect=dto.effect,
            field_path=dto.field_path,
            operator=dto.operator,
            threshold_value=dto.threshold_value,
            target_system=dto.target_system,
            tool_contains=dto.tool_contains,
            reason=dto.reason,
        )

    @staticmethod
    def to_version_dto(entity: PolicyVersionEntity) -> PolicyVersionResponseDto:
        return PolicyVersionResponseDto(
            id=str(entity.id),
            policy_id=str(entity.policy_id),
            tenant_id=str(entity.tenant_id),
            version_num=entity.version_num,
            english_prompt=entity.english_prompt,
            compiled_rego=entity.compiled_rego,
            test_cases=entity.test_cases,
            status=entity.status,
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
        )

    @classmethod
    def to_policy_dto(cls, entity: PolicyEntity) -> PolicyResponseDto:
        return PolicyResponseDto(
            id=str(entity.id),
            tenant_id=str(entity.tenant_id),
            name=entity.name,
            description=entity.description,
            active_version_id=(
                str(entity.active_version_id) if entity.active_version_id else None
            ),
            enforcement_mode=entity.enforcement_mode,
            latest_version=(
                cls.to_version_dto(entity.latest_version) if entity.latest_version else None
            ),
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
            updated_at=entity.updated_at.isoformat().replace("+00:00", "Z"),
        )

    @staticmethod
    def to_simulation_dto(entity: PolicySimulationResult) -> PolicySimulationResponseDto:
        return PolicySimulationResponseDto(
            decision=entity.decision,
            reasons=entity.reasons,
            evaluated_input=entity.evaluated_input,
        )
