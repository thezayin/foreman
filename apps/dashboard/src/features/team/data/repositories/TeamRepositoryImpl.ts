import { ForemanRole } from "@/core/auth/sessionStore";
import { AppEnvConfig } from "@/core/config/env";
import { DomainError } from "@/core/errors/DomainError";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import {
  DevTokenDto,
  KmsStatusDto,
  PrincipalDto,
  TenantUserDto,
} from "@/features/team/data/dtos/TeamDtos";
import { TeamMapper } from "@/features/team/data/mappers/TeamMapper";
import {
  CreateTenantUserCommand,
  DevTokenEntity,
  KmsStatusEntity,
  TenantUserEntity,
  VerifiedPrincipalEntity,
} from "@/features/team/domain/entities/TeamEntities";
import { TeamRepository } from "@/features/team/domain/repositories/TeamRepository";

function toDomainError(code: string, err: unknown): DomainError {
  const message = err instanceof Error ? err.message : "Unexpected team/auth API error";
  return Object.assign(new Error(message), { code }) as DomainError;
}

export class TeamRepositoryImpl implements TeamRepository {
  constructor(private readonly env: AppEnvConfig) {}

  private get baseUrl(): string {
    return this.env.controlPlaneBaseUrl.replace(/\/+$/, "");
  }

  async getCurrentPrincipal(): Promise<Result<VerifiedPrincipalEntity>> {
    try {
      const dto = await requestJsonWithTimeout<PrincipalDto>(`${this.baseUrl}/v1/auth/me`, {
        method: "GET",
        timeoutMs: 4000,
      });
      return success(TeamMapper.toPrincipalEntity(dto));
    } catch (err) {
      return failure(toDomainError("AUTH_PRINCIPAL_FAILED", err));
    }
  }

  async getKmsStatus(): Promise<Result<KmsStatusEntity>> {
    try {
      const dto = await requestJsonWithTimeout<KmsStatusDto>(
        `${this.baseUrl}/v1/vault/kms-status`,
        {
          method: "GET",
          timeoutMs: 4000,
        },
      );
      return success(TeamMapper.toKmsEntity(dto));
    } catch (err) {
      return failure(toDomainError("KMS_STATUS_FAILED", err));
    }
  }

  async mintDevToken(
    tenantId: string,
    email: string,
    role: ForemanRole,
  ): Promise<Result<DevTokenEntity>> {
    try {
      const dto = await requestJsonWithTimeout<DevTokenDto>(
        `${this.baseUrl}/v1/auth/dev-token`,
        {
          method: "POST",
          body: {
            tenant_id: tenantId,
            email,
            role,
            ttl_seconds: 3600,
          },
          timeoutMs: 5000,
        },
      );
      return success(TeamMapper.toDevTokenEntity(dto));
    } catch (err) {
      return failure(toDomainError("MINT_DEV_TOKEN_FAILED", err));
    }
  }

  async listUsers(): Promise<Result<readonly TenantUserEntity[]>> {
    try {
      const dtos = await requestJsonWithTimeout<TenantUserDto[]>(`${this.baseUrl}/v1/users`, {
        method: "GET",
        timeoutMs: 5000,
      });
      return success(dtos.map((d) => TeamMapper.toUserEntity(d)));
    } catch (err) {
      return failure(toDomainError("LIST_USERS_FAILED", err));
    }
  }

  async createUser(command: CreateTenantUserCommand): Promise<Result<TenantUserEntity>> {
    try {
      const dto = await requestJsonWithTimeout<TenantUserDto>(`${this.baseUrl}/v1/users`, {
        method: "POST",
        body: {
          email: command.email,
          full_name: command.fullName,
          role: command.role,
          external_auth_id: command.externalAuthId ?? null,
          password: command.password && command.password.trim().length > 0 ? command.password : null,
        },
        timeoutMs: 5000,
      });
      return success(TeamMapper.toUserEntity(dto));
    } catch (err) {
      return failure(toDomainError("CREATE_USER_FAILED", err));
    }
  }

  async updateUserRole(userId: string, role: ForemanRole): Promise<Result<TenantUserEntity>> {
    try {
      const dto = await requestJsonWithTimeout<TenantUserDto>(
        `${this.baseUrl}/v1/users/${userId}/role`,
        {
          method: "PATCH",
          body: { role },
          timeoutMs: 5000,
        },
      );
      return success(TeamMapper.toUserEntity(dto));
    } catch (err) {
      return failure(toDomainError("UPDATE_USER_ROLE_FAILED", err));
    }
  }

  async deleteUser(userId: string): Promise<Result<void>> {
    try {
      await requestJsonWithTimeout<unknown>(`${this.baseUrl}/v1/users/${userId}`, {
        method: "DELETE",
        timeoutMs: 5000,
      });
      return success(undefined);
    } catch (err) {
      return failure(toDomainError("DELETE_USER_FAILED", err));
    }
  }
}
