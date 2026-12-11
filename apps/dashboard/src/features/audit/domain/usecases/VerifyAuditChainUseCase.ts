import { Result } from "@/core/result/Result";
import { AuditChainVerificationEntity } from "@/features/audit/domain/entities/AuditEntity";

export interface VerifyAuditChainUseCase {
  execute(): Promise<Result<AuditChainVerificationEntity>>;
}
