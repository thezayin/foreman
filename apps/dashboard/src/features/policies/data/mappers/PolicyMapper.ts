import {
  CreatePolicyRequestDto,
  PolicyResponseDto,
  PolicySimulationResponseDto,
  PolicyVersionResponseDto,
  SimulatePolicyRequestDto,
} from "@/features/policies/data/dtos/PolicyDtos";
import {
  CreatePolicyCommand,
  PolicyEntity,
  PolicySimulationEntity,
  PolicyVersionEntity,
  SimulatePolicyCommand,
} from "@/features/policies/domain/entities/PolicyEntity";

export class PolicyMapper {
  static toCreateDto(command: CreatePolicyCommand): CreatePolicyRequestDto {
    return {
      name: command.name.trim(),
      description: command.description?.trim() ? command.description.trim() : null,
      enforcement_mode: command.enforcementMode,
      english_prompt: command.englishPrompt.trim(),
    };
  }

  static toSimulateDto(command: SimulatePolicyCommand): SimulatePolicyRequestDto {
    return {
      english_prompt: command.englishPrompt,
      compiled_rego: command.compiledRego,
      sample_input: command.sampleInput,
    };
  }

  static toVersionEntity(dto: PolicyVersionResponseDto): PolicyVersionEntity {
    return {
      id: dto.id,
      policyId: dto.policy_id,
      tenantId: dto.tenant_id,
      versionNum: dto.version_num,
      englishPrompt: dto.english_prompt,
      compiledRego: dto.compiled_rego,
      status: dto.status,
      createdAt: dto.created_at,
    };
  }

  static toPolicyEntity(dto: PolicyResponseDto): PolicyEntity {
    return {
      id: dto.id,
      tenantId: dto.tenant_id,
      name: dto.name,
      description: dto.description,
      activeVersionId: dto.active_version_id,
      enforcementMode: dto.enforcement_mode,
      latestVersion: dto.latest_version
        ? PolicyMapper.toVersionEntity(dto.latest_version)
        : null,
      createdAt: dto.created_at,
      updatedAt: dto.updated_at,
    };
  }

  static toSimulationEntity(dto: PolicySimulationResponseDto): PolicySimulationEntity {
    return {
      decision: dto.decision,
      reasons: dto.reasons,
      evaluatedInput: dto.evaluated_input,
    };
  }
}
