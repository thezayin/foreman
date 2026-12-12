import {
  DevTokenDto,
  KmsStatusDto,
  PrincipalDto,
  TenantUserDto,
} from "@/features/team/data/dtos/TeamDtos";
import {
  DevTokenEntity,
  KmsStatusEntity,
  TenantUserEntity,
  VerifiedPrincipalEntity,
} from "@/features/team/domain/entities/TeamEntities";

export class TeamMapper {
  static toUserEntity(dto: TenantUserDto): TenantUserEntity {
    return {
      id: dto.id,
      tenantId: dto.tenant_id,
      email: dto.email,
      fullName: dto.full_name,
      role: dto.role,
      externalAuthId: dto.external_auth_id ?? null,
      createdAt: dto.created_at,
    };
  }

  static toPrincipalEntity(dto: PrincipalDto): VerifiedPrincipalEntity {
    return {
      userId: dto.user_id,
      tenantId: dto.tenant_id,
      email: dto.email,
      role: dto.role,
      authMethod: dto.auth_method,
    };
  }

  static toKmsEntity(dto: KmsStatusDto): KmsStatusEntity {
    return {
      tenantId: dto.tenant_id,
      kmsProvider: dto.kms_provider,
      envelopeAlgorithm: dto.envelope_algorithm,
      tenantAadBinding: dto.tenant_aad_binding,
    };
  }

  static toDevTokenEntity(dto: DevTokenDto): DevTokenEntity {
    return {
      accessToken: dto.access_token,
      tokenType: dto.token_type,
      expiresIn: dto.expires_in,
      role: dto.role,
      tenantId: dto.tenant_id,
      email: dto.email,
    };
  }
}
