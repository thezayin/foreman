import { Result } from "@/core/result/Result";
import { AuditChainVerificationEntity } from "@/features/audit/domain/entities/AuditEntity";
import { AuditRepository } from "@/features/audit/domain/repositories/AuditRepository";
import { VerifyAuditChainUseCase } from "@/features/audit/domain/usecases/VerifyAuditChainUseCase";

export class VerifyAuditChainUseCaseImpl implements VerifyAuditChainUseCase {
  constructor(private readonly repository: AuditRepository) {}

  async execute(): Promise<Result<AuditChainVerificationEntity>> {
    return this.repository.verifyChain();
  }
}
