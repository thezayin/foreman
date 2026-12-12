import { Result } from "@/core/result/Result";
import {
  CreateNotificationChannelCommand,
  NotificationChannelEntity,
  NotificationTestResultEntity,
  UpdateNotificationChannelCommand,
} from "@/features/notifications/domain/entities/NotificationChannelEntity";

export interface NotificationRepository {
  listChannels(): Promise<Result<readonly NotificationChannelEntity[]>>;
  createChannel(
    command: CreateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>>;
  updateChannel(
    command: UpdateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>>;
  deleteChannel(channelId: string): Promise<Result<void>>;
  testChannel(channelId: string): Promise<Result<NotificationTestResultEntity>>;
}
