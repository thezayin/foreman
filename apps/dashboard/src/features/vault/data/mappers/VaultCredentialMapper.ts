import {
  CreateVaultCredentialRequestDto,
  VaultCredentialResponseDto,
} from "@/features/vault/data/dtos/VaultCredentialDtos";
import {
  StoreVaultCredentialCommand,
  VaultCredentialEntity,
} from "@/features/vault/domain/entities/VaultCredentialEntity";

export class VaultCredentialMapper {
  static toCreateDto(
    command: StoreVaultCredentialCommand,
  ): CreateVaultCredentialRequestDto {
    return {
      name: command.name.trim(),
      provider: command.provider.trim().toLowerCase(),
      plaintext_secret: command.plaintextSecret.trim(),
      upstream_base_url: command.upstreamBaseUrl.trim(),
      auth_header_name: command.authHeaderName.trim() || "Authorization",
      auth_scheme: command.authScheme.trim(),
    };
  }

  static toEntity(dto: VaultCredentialResponseDto): VaultCredentialEntity {
    return {
      id: dto.id,
      tenantId: dto.tenant_id,
      name: dto.name,
      provider: dto.provider,
      upstreamBaseUrl: dto.upstream_base_url,
      authHeaderName: dto.auth_header_name,
      authScheme: dto.auth_scheme,
      keyVersion: dto.key_version,
      createdAt: dto.created_at,
    };
  }
}
