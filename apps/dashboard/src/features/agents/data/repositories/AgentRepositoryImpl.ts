import { AppEnvConfig } from "@/core/config/env";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import {
  AgentResponseDto,
  CreatedAgentResponseDto,
} from "@/features/agents/data/dtos/AgentDtos";
import { AgentMapper } from "@/features/agents/data/mappers/AgentMapper";
import {
  AgentEntity,
  AgentStatus,
  MintedAgentEntity,
  RegisterAgentCommand,
} from "@/features/agents/domain/entities/AgentEntity";
import { AgentError } from "@/features/agents/domain/errors/AgentError";
import { AgentRepository } from "@/features/agents/domain/repositories/AgentRepository";

export class AgentRepositoryImpl implements AgentRepository {
  constructor(private readonly envConfig: AppEnvConfig) {}

  async listAgents(): Promise<Result<readonly AgentEntity[]>> {
    try {
      const dtos = await requestJsonWithTimeout<readonly AgentResponseDto[]>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/agents`,
        {
          method: "GET",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(dtos.map((dto) => AgentMapper.toEntity(dto)));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to load agents";
      return failure(new AgentError(detail, detail));
    }
  }

  async registerAgent(command: RegisterAgentCommand): Promise<Result<MintedAgentEntity>> {
    try {
      const dto = await requestJsonWithTimeout<CreatedAgentResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/agents`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: AgentMapper.toCreateDto(command),
        },
      );
      return success(AgentMapper.toMintedEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to register agent";
      return failure(new AgentError(detail, detail));
    }
  }

  async updateAgentStatus(
    agentId: string,
    status: AgentStatus,
  ): Promise<Result<AgentEntity>> {
    try {
      const dto = await requestJsonWithTimeout<AgentResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/agents/${agentId}/status`,
        {
          method: "PATCH",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
          body: { status },
        },
      );
      return success(AgentMapper.toEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to update agent status";
      return failure(new AgentError(detail, detail));
    }
  }

  async triggerKillSwitch(agentId: string): Promise<Result<AgentEntity>> {
    try {
      const dto = await requestJsonWithTimeout<AgentResponseDto>(
        `${this.envConfig.controlPlaneBaseUrl}/v1/agents/${agentId}/kill-switch`,
        {
          method: "POST",
          headers: { "X-Tenant-ID": this.envConfig.defaultTenantId },
        },
      );
      return success(AgentMapper.toEntity(dto));
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : "Failed to trigger kill switch";
      return failure(new AgentError(detail, detail));
    }
  }
}
