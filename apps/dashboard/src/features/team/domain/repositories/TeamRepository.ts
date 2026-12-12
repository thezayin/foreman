import { ForemanRole } from "@/core/auth/sessionStore";
import { Result } from "@/core/result/Result";
import {
  CreateTenantUserCommand,
  DevTokenEntity,
  KmsStatusEntity,
  TenantUserEntity,
  VerifiedPrincipalEntity,
} from "@/features/team/domain/entities/TeamEntities";

export interface TeamRepository {
  getCurrentPrincipal(): Promise<Result<VerifiedPrincipalEntity>>;
  getKmsStatus(): Promise<Result<KmsStatusEntity>>;
  mintDevToken(
    tenantId: string,
    email: string,
    role: ForemanRole,
  ): Promise<Result<DevTokenEntity>>;
  listUsers(): Promise<Result<readonly TenantUserEntity[]>>;
  createUser(command: CreateTenantUserCommand): Promise<Result<TenantUserEntity>>;
  updateUserRole(userId: string, role: ForemanRole): Promise<Result<TenantUserEntity>>;
  deleteUser(userId: string): Promise<Result<void>>;
}
