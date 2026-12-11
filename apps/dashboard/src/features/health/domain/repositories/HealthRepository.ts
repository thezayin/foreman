import { Result } from "@/core/result/Result";
import { SystemHealthEntity } from "@/features/health/domain/entities/SystemHealthEntity";

export interface HealthRepository {
  fetchServiceHealth(
    serviceKey: "gateway" | "control-plane",
    endpointUrl: string,
  ): Promise<Result<SystemHealthEntity>>;
}
