import { Result } from "@/core/result/Result";
import {
  AuditDecision,
  AuditEventEntity,
} from "@/features/audit/domain/entities/AuditEntity";
import { AuditRepository } from "@/features/audit/domain/repositories/AuditRepository";
import { ListAuditEventsUseCase } from "@/features/audit/domain/usecases/ListAuditEventsUseCase";

export class ListAuditEventsUseCaseImpl implements ListAuditEventsUseCase {
  constructor(private readonly repository: AuditRepository) {}

  async execute(
    decisionFilter: AuditDecision | "ALL",
  ): Promise<Result<readonly AuditEventEntity[]>> {
    return this.repository.listEvents(decisionFilter);
  }
}
