import { Result } from "@/core/result/Result";
import { SystemHealthEntity } from "@/features/health/domain/entities/SystemHealthEntity";

export interface CheckSystemHealthUseCase {
  executeAll(): Promise<readonly Result<SystemHealthEntity>[]>;
}
