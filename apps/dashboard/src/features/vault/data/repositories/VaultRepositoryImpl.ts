import { AppEnvConfig } from "@/core/config/env";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import { VaultCredentialResponseDto } from "@/features/vault/data/dtos/VaultCredentialDtos";
import { VaultCredentialMapper } from "@/features/vault/data/mappers/VaultCredentialMapper";
import {
  StoreVaultCredentialCommand,
  VaultCredentialEntity,
} from "@/features/vault/domain/entities/VaultCredentialEntity";
import { VaultError } from "@/features/vault/domain/errors/VaultError";
import { VaultRepository } from "@/features/vault/domain/repositories/VaultRepository";

export class VaultRepositoryImpl implements VaultRepository {
  constructor(private readonly envConfig: AppEnvConfig) {}

  async listCredentials(): Promise<Result<readonly VaultCredentialEntity[]>> {
    try {
      const dtos = await requestJsonWithTimeout<readonly VaultCredentialResponseDto[]>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/vault/credentials`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(dtos.map((dto) => VaultCredentialMapper.toEntity(dto)));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to load credentials";
      return failure(new VaultError(detail, detail));
    }
  }

  async storeCredential(
    command: StoreVaultCredentialCommand,
  ): Promise<Result<VaultCredentialEntity>> {
    try {
      const dto = await requestJsonWithTimeout<VaultCredentialResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/vault/credentials`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: VaultCredentialMapper.toCreateDto(command),
        },
      );
      return success(VaultCredentialMapper.toEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to store credential";
      return failure(new VaultError(detail, detail));
    }
  }
}
