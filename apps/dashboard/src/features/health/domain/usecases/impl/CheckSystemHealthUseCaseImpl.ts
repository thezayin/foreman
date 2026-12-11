import { AppEnvConfig } from "@/core/config/env";
import { Result } from "@/core/result/Result";
import { SystemHealthEntity } from "@/features/health/domain/entities/SystemHealthEntity";
import { HealthRepository } from "@/features/health/domain/repositories/HealthRepository";
import { CheckSystemHealthUseCase } from "@/features/health/domain/usecases/CheckSystemHealthUseCase";

export class CheckSystemHealthUseCaseImpl implements CheckSystemHealthUseCase {
  constructor(
    private readonly repository: HealthRepository,
    private readonly envConfig: AppEnvConfig,
  ) {}

  async executeAll(): Promise<readonly Result<SystemHealthEntity>[]> {
    return Promise.all([
      this.repository.fetchServiceHealth(
        "gateway",
        `${this.envConfig.gatewayBaseUrl}/healthz`,
      ),
      this.repository.fetchServiceHealth(
        "control-plane",
        `${this.envConfig.controlPlaneBaseUrl}/healthz`,
      ),
    ]);
  }
}
