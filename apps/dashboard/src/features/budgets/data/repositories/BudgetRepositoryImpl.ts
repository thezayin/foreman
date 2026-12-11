import { AppEnvConfig } from "@/core/config/env";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import {
  AgentBudgetSummaryResponseDto,
  TenantSpendOverviewResponseDto,
} from "@/features/budgets/data/dtos/BudgetDtos";
import { BudgetMapper } from "@/features/budgets/data/mappers/BudgetMapper";
import {
  AgentBudgetSummaryEntity,
  TenantSpendOverviewEntity,
  UpdateAgentBudgetCommand,
} from "@/features/budgets/domain/entities/BudgetEntity";
import { BudgetError } from "@/features/budgets/domain/errors/BudgetError";
import { BudgetRepository } from "@/features/budgets/domain/repositories/BudgetRepository";

export class BudgetRepositoryImpl implements BudgetRepository {
  constructor(private readonly envConfig: AppEnvConfig) {}

  async getSpendOverview(): Promise<Result<TenantSpendOverviewEntity>> {
    try {
      const dto = await requestJsonWithTimeout<TenantSpendOverviewResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/budgets/overview`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(BudgetMapper.toOverviewEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to load spend overview";
      return failure(new BudgetError(detail, detail));
    }
  }

  async updateAgentBudget(
    command: UpdateAgentBudgetCommand,
  ): Promise<Result<AgentBudgetSummaryEntity>> {
    try {
      const dto = await requestJsonWithTimeout<AgentBudgetSummaryResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/budgets/agents/${command.agentId}`,
        {
          method: "PATCH",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: BudgetMapper.toUpdateDto(command),
        },
      );
      return success(BudgetMapper.toAgentEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to update agent budget";
      return failure(new BudgetError(detail, detail));
    }
  }
}
