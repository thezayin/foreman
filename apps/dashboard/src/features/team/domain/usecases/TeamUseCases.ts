import { ForemanRole } from "@/core/auth/sessionStore";
import { Result } from "@/core/result/Result";
import {
  CreateTenantUserCommand,
  DevTokenEntity,
  KmsStatusEntity,
  TenantUserEntity,
  VerifiedPrincipalEntity,
} from "@/features/team/domain/entities/TeamEntities";

export interface LoadTeamContextUseCase {
  execute(): Promise<
    Result<{
      readonly principal: VerifiedPrincipalEntity;
      readonly kms: KmsStatusEntity;
      readonly users: readonly TenantUserEntity[];
    }>
  >;
}

export interface CreateTenantUserUseCase {
  execute(command: CreateTenantUserCommand): Promise<Result<TenantUserEntity>>;
}

export interface UpdateTenantUserRoleUseCase {
  execute(userId: string, role: ForemanRole): Promise<Result<TenantUserEntity>>;
}

export interface DeleteTenantUserUseCase {
  execute(userId: string): Promise<Result<void>>;
}

export interface MintDevTokenUseCase {
  execute(tenantId: string, email: string, role: ForemanRole): Promise<Result<DevTokenEntity>>;
}
