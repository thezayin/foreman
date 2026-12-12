import { NotificationChannelType } from "@/features/notifications/domain/entities/NotificationChannelEntity";

export interface NotificationChannelDto {
  readonly id: string;
  readonly tenant_id: string;
  readonly name: string;
  readonly channel_type: NotificationChannelType;
  readonly webhook_url: string;
  readonly has_signing_secret: boolean;
  readonly signing_secret_preview?: string | null;
  readonly signing_secret?: string | null;
  readonly enabled: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface NotificationTestResponseDto {
  readonly channel_id: string;
  readonly channel_name: string;
  readonly channel_type: NotificationChannelType;
  readonly delivered: boolean;
  readonly upstream_status_code: number;
  readonly detail: string;
}
