import { fetchJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import { HealthResponseDto } from "@/features/health/data/dtos/HealthStatusDto";
import { HealthMapper } from "@/features/health/data/mappers/HealthMapper";
import { SystemHealthEntity } from "@/features/health/domain/entities/SystemHealthEntity";
import { HealthCheckError } from "@/features/health/domain/errors/HealthCheckError";
import { HealthRepository } from "@/features/health/domain/repositories/HealthRepository";

export class HealthRepositoryImpl implements HealthRepository {
  async fetchServiceHealth(
    serviceKey: "gateway" | "control-plane",
    endpointUrl: string,
  ): Promise<Result<SystemHealthEntity>> {
    try {
      const dto = await fetchJsonWithTimeout<HealthResponseDto>(endpointUrl, 3000);
      return success(HealthMapper.toEntity(serviceKey, dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Unknown network error";
      return failure(
        new HealthCheckError(`Failed to reach ${serviceKey} at ${endpointUrl}`, detail),
      );
    }
  }
}
