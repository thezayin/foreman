export type NotificationChannelType = "slack_webhook" | "hmac_webhook";

export interface NotificationChannelEntity {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly channelType: NotificationChannelType;
  readonly webhookUrl: string;
  readonly hasSigningSecret: boolean;
  readonly signingSecretPreview: string | null;
  readonly signingSecret: string | null;
  readonly enabled: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateNotificationChannelCommand {
  readonly name: string;
  readonly channelType: NotificationChannelType;
  readonly webhookUrl: string;
  readonly signingSecret?: string;
  readonly enabled: boolean;
}

export interface UpdateNotificationChannelCommand {
  readonly channelId: string;
  readonly name?: string;
  readonly webhookUrl?: string;
  readonly signingSecret?: string;
  readonly enabled?: boolean;
}

export interface NotificationTestResultEntity {
  readonly channelId: string;
  readonly channelName: string;
  readonly channelType: NotificationChannelType;
  readonly delivered: boolean;
  readonly upstreamStatusCode: number;
  readonly detail: string;
}
