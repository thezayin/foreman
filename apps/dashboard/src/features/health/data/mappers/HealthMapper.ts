import { HealthResponseDto } from "@/features/health/data/dtos/HealthStatusDto";
import { SystemHealthEntity } from "@/features/health/domain/entities/SystemHealthEntity";

export class HealthMapper {
  static toEntity(
    serviceKey: "gateway" | "control-plane",
    dto: HealthResponseDto,
  ): SystemHealthEntity {
    const normalizedStatus =
      dto.status === "healthy"
        ? "healthy"
        : dto.status === "degraded"
          ? "degraded"
          : "unreachable";

    return {
      serviceKey,
      serviceName: dto.service,
      status: normalizedStatus,
      region: dto.region,
      dependencies: dto.dependencies.map((dep) => ({
        name: dep.name,
        healthy: dep.healthy,
        latencyMs: dep.latency_ms,
        detail: dep.detail,
      })),
      checkedAt: dto.checked_at,
    };
  }
}
