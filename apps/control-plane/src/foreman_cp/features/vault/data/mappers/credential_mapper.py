from foreman_cp.features.vault.data.dtos.credential_dtos import CredentialResponseDto
from foreman_cp.features.vault.domain.entities.credential_entity import CredentialEntity


class CredentialMapper:
    @staticmethod
    def to_response_dto(entity: CredentialEntity) -> CredentialResponseDto:
        return CredentialResponseDto(
            id=str(entity.id),
            tenant_id=str(entity.tenant_id),
            name=entity.name,
            provider=entity.provider,
            upstream_base_url=entity.upstream_base_url,
            auth_header_name=entity.auth_header_name,
            auth_scheme=entity.auth_scheme,
            key_version=entity.key_version,
            created_at=entity.created_at.isoformat().replace("+00:00", "Z"),
        )
