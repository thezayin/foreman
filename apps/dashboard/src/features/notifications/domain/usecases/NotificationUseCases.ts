import { Result } from "@/core/result/Result";
import {
  CreateNotificationChannelCommand,
  NotificationChannelEntity,
  NotificationTestResultEntity,
  UpdateNotificationChannelCommand,
} from "@/features/notifications/domain/entities/NotificationChannelEntity";

export interface ListNotificationChannelsUseCase {
  execute(): Promise<Result<readonly NotificationChannelEntity[]>>;
}

export interface CreateNotificationChannelUseCase {
  execute(
    command: CreateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>>;
}

export interface UpdateNotificationChannelUseCase {
  execute(
    command: UpdateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>>;
}

export interface DeleteNotificationChannelUseCase {
  execute(channelId: string): Promise<Result<void>>;
}

export interface TestNotificationChannelUseCase {
  execute(channelId: string): Promise<Result<NotificationTestResultEntity>>;
}
