import { Result } from "@/core/result/Result";
import {
  AuditDecision,
  AuditEventEntity,
} from "@/features/audit/domain/entities/AuditEntity";

export interface ListAuditEventsUseCase {
  execute(
    decisionFilter: AuditDecision | "ALL",
  ): Promise<Result<readonly AuditEventEntity[]>>;
}
