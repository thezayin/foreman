import { AppEnvConfig } from "@/core/config/env";
import { DomainError } from "@/core/errors/DomainError";
import { requestJsonWithTimeout } from "@/core/network/httpClient";
import { failure, Result, success } from "@/core/result/Result";
import {
  NotificationChannelDto,
  NotificationTestResponseDto,
} from "@/features/notifications/data/dtos/NotificationDtos";
import { NotificationMapper } from "@/features/notifications/data/mappers/NotificationMapper";
import {
  CreateNotificationChannelCommand,
  NotificationChannelEntity,
  NotificationTestResultEntity,
  UpdateNotificationChannelCommand,
} from "@/features/notifications/domain/entities/NotificationChannelEntity";
import { NotificationRepository } from "@/features/notifications/domain/repositories/NotificationRepository";

function toDomainError(code: string, err: unknown): DomainError {
  const message = err instanceof Error ? err.message : "Unexpected notification API error";
  return Object.assign(new Error(message), { code }) as DomainError;
}

export class NotificationRepositoryImpl implements NotificationRepository {
  constructor(private readonly env: AppEnvConfig) {}

  private get baseUrl(): string {
    return `${this.env.controlPlaneBaseUrl.replace(/\/+$/, "")}/v1/notifications`;
  }

  private get tenantHeaders(): Record<string, string> {
    return {
      "X-Tenant-ID": this.env.defaultTenantId,
    };
  }

  async listChannels(): Promise<Result<readonly NotificationChannelEntity[]>> {
    try {
      const dtos = await requestJsonWithTimeout<NotificationChannelDto[]>(
        `${this.baseUrl}/channels`,
        {
          method: "GET",
          headers: this.tenantHeaders,
          timeoutMs: 5000,
        },
      );
      return success(dtos.map((dto) => NotificationMapper.toChannelEntity(dto)));
    } catch (err) {
      return failure(toDomainError("NOTIFICATION_LIST_FAILED", err));
    }
  }

  async createChannel(
    command: CreateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>> {
    try {
      const payload: Record<string, unknown> = {
        name: command.name,
        channel_type: command.channelType,
        webhook_url: command.webhookUrl,
        enabled: command.enabled,
      };
      if (command.signingSecret && command.signingSecret.trim().length > 0) {
        payload.signing_secret = command.signingSecret.trim();
      }
      const dto = await requestJsonWithTimeout<NotificationChannelDto>(
        `${this.baseUrl}/channels`,
        {
          method: "POST",
          headers: this.tenantHeaders,
          body: payload,
          timeoutMs: 6000,
        },
      );
      return success(NotificationMapper.toChannelEntity(dto));
    } catch (err) {
      return failure(toDomainError("NOTIFICATION_CREATE_FAILED", err));
    }
  }

  async updateChannel(
    command: UpdateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>> {
    try {
      const payload: Record<string, unknown> = {};
      if (command.name !== undefined) payload.name = command.name;
      if (command.webhookUrl !== undefined) payload.webhook_url = command.webhookUrl;
      if (command.signingSecret !== undefined) payload.signing_secret = command.signingSecret;
      if (command.enabled !== undefined) payload.enabled = command.enabled;

      const dto = await requestJsonWithTimeout<NotificationChannelDto>(
        `${this.baseUrl}/channels/${command.channelId}`,
        {
          method: "PATCH",
          headers: this.tenantHeaders,
          body: payload,
          timeoutMs: 6000,
        },
      );
      return success(NotificationMapper.toChannelEntity(dto));
    } catch (err) {
      return failure(toDomainError("NOTIFICATION_UPDATE_FAILED", err));
    }
  }

  async deleteChannel(channelId: string): Promise<Result<void>> {
    try {
      await requestJsonWithTimeout<unknown>(`${this.baseUrl}/channels/${channelId}`, {
        method: "DELETE",
        headers: this.tenantHeaders,
        timeoutMs: 5000,
      });
      return success(undefined);
    } catch (err) {
      return failure(toDomainError("NOTIFICATION_DELETE_FAILED", err));
    }
  }

  async testChannel(channelId: string): Promise<Result<NotificationTestResultEntity>> {
    try {
      const dto = await requestJsonWithTimeout<NotificationTestResponseDto>(
        `${this.baseUrl}/channels/${channelId}/test`,
        {
          method: "POST",
          headers: this.tenantHeaders,
          timeoutMs: 9000,
        },
      );
      return success(NotificationMapper.toTestEntity(dto));
    } catch (err) {
      return failure(toDomainError("NOTIFICATION_TEST_FAILED", err));
    }
  }
}
