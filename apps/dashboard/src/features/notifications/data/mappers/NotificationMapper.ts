import {
  NotificationChannelDto,
  NotificationTestResponseDto,
} from "@/features/notifications/data/dtos/NotificationDtos";
import {
  NotificationChannelEntity,
  NotificationTestResultEntity,
} from "@/features/notifications/domain/entities/NotificationChannelEntity";

export class NotificationMapper {
  static toChannelEntity(dto: NotificationChannelDto): NotificationChannelEntity {
    return {
      id: dto.id,
      tenantId: dto.tenant_id,
      name: dto.name,
      channelType: dto.channel_type,
      webhookUrl: dto.webhook_url,
      hasSigningSecret: dto.has_signing_secret,
      signingSecretPreview: dto.signing_secret_preview ?? null,
      signingSecret: dto.signing_secret ?? null,
      enabled: dto.enabled,
      createdAt: dto.created_at,
      updatedAt: dto.updated_at,
    };
  }

  static toTestEntity(dto: NotificationTestResponseDto): NotificationTestResultEntity {
    return {
      channelId: dto.channel_id,
      channelName: dto.channel_name,
      channelType: dto.channel_type,
      delivered: dto.delivered,
      upstreamStatusCode: dto.upstream_status_code,
      detail: dto.detail,
    };
  }
}
