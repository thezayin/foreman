import {
  AgentResponseDto,
  CreatedAgentResponseDto,
  CreateAgentRequestDto,
} from "@/features/agents/data/dtos/AgentDtos";
import {
  AgentEntity,
  MintedAgentEntity,
  RegisterAgentCommand,
} from "@/features/agents/domain/entities/AgentEntity";

export class AgentMapper {
  static toCreateDto(command: RegisterAgentCommand): CreateAgentRequestDto {
    return {
      name: command.name.trim(),
      team_name: command.teamName.trim() || "default",
      description: command.description?.trim() ? command.description.trim() : null,
      default_credential_id: command.defaultCredentialId,
      daily_budget_usd: command.dailyBudgetUsd,
    };
  }

  static toEntity(dto: AgentResponseDto): AgentEntity {
    return {
      id: dto.id,
      tenantId: dto.tenant_id,
      name: dto.name,
      teamName: dto.team_name,
      description: dto.description,
      tokenPrefix: dto.token_prefix,
      defaultCredentialId: dto.default_credential_id,
      dailyBudgetUsd: dto.daily_budget_usd,
      monthlyBudgetUsd: dto.monthly_budget_usd,
      status: dto.status,
      lastSeenAt: dto.last_seen_at,
      createdAt: dto.created_at,
      updatedAt: dto.updated_at,
    };
  }

  static toMintedEntity(dto: CreatedAgentResponseDto): MintedAgentEntity {
    return {
      agent: AgentMapper.toEntity(dto.agent),
      plaintextToken: dto.plaintext_token,
    };
  }
}
