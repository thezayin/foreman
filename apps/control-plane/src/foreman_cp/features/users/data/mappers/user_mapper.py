from foreman_cp.features.users.data.dtos.user_dtos import TenantUserResponseDto
from foreman_cp.features.users.domain.entities.user_entities import TenantUserEntity


class UserMapper:
    @staticmethod
    def to_dto(entity: TenantUserEntity) -> TenantUserResponseDto:
        return TenantUserResponseDto(
            id=str(entity.id),
            tenant_id=str(entity.tenant_id),
            email=entity.email,
            full_name=entity.full_name,
            role=entity.role,
            external_auth_id=entity.external_auth_id,
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
        )
