import { AppEnvConfig } from "@/core/config/env";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import {
  PolicyResponseDto,
  PolicySimulationResponseDto,
} from "@/features/policies/data/dtos/PolicyDtos";
import { PolicyMapper } from "@/features/policies/data/mappers/PolicyMapper";
import {
  CreatePolicyCommand,
  PolicyEntity,
  PolicySimulationEntity,
  SimulatePolicyCommand,
} from "@/features/policies/domain/entities/PolicyEntity";
import { PolicyError } from "@/features/policies/domain/errors/PolicyError";
import { PolicyRepository } from "@/features/policies/domain/repositories/PolicyRepository";

export class PolicyRepositoryImpl implements PolicyRepository {
  constructor(private readonly envConfig: AppEnvConfig) {}

  async listPolicies(): Promise<Result<readonly PolicyEntity[]>> {
    try {
      const dtos = await requestJsonWithTimeout<readonly PolicyResponseDto[]>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/policies`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(dtos.map((dto) => PolicyMapper.toPolicyEntity(dto)));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to load policies";
      return failure(new PolicyError(detail, detail));
    }
  }

  async createPolicy(command: CreatePolicyCommand): Promise<Result<PolicyEntity>> {
    try {
      const dto = await requestJsonWithTimeout<PolicyResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/policies`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: PolicyMapper.toCreateDto(command),
        },
      );
      return success(PolicyMapper.toPolicyEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to compile policy";
      return failure(new PolicyError(detail, detail));
    }
  }

  async publishVersion(
    policyId: string,
    versionId: string,
  ): Promise<Result<PolicyEntity>> {
    try {
      const dto = await requestJsonWithTimeout<PolicyResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/policies/${policyId}/versions/${versionId}/publish`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(PolicyMapper.toPolicyEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to publish policy version";
      return failure(new PolicyError(detail, detail));
    }
  }

  async simulatePolicy(
    command: SimulatePolicyCommand,
  ): Promise<Result<PolicySimulationEntity>> {
    try {
      const dto = await requestJsonWithTimeout<PolicySimulationResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/policies/simulate`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: PolicyMapper.toSimulateDto(command),
        },
      );
      return success(PolicyMapper.toSimulationEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Policy simulation failed";
      return failure(new PolicyError(detail, detail));
    }
  }
}
