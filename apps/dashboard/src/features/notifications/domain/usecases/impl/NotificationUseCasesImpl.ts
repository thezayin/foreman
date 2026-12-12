import { Result } from "@/core/result/Result";
import {
  CreateNotificationChannelCommand,
  NotificationChannelEntity,
  NotificationTestResultEntity,
  UpdateNotificationChannelCommand,
} from "@/features/notifications/domain/entities/NotificationChannelEntity";
import { NotificationRepository } from "@/features/notifications/domain/repositories/NotificationRepository";
import {
  CreateNotificationChannelUseCase,
  DeleteNotificationChannelUseCase,
  ListNotificationChannelsUseCase,
  TestNotificationChannelUseCase,
  UpdateNotificationChannelUseCase,
} from "@/features/notifications/domain/usecases/NotificationUseCases";

export class ListNotificationChannelsUseCaseImpl implements ListNotificationChannelsUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  execute(): Promise<Result<readonly NotificationChannelEntity[]>> {
    return this.repository.listChannels();
  }
}

export class CreateNotificationChannelUseCaseImpl implements CreateNotificationChannelUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  execute(
    command: CreateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>> {
    return this.repository.createChannel(command);
  }
}

export class UpdateNotificationChannelUseCaseImpl implements UpdateNotificationChannelUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  execute(
    command: UpdateNotificationChannelCommand,
  ): Promise<Result<NotificationChannelEntity>> {
    return this.repository.updateChannel(command);
  }
}

export class DeleteNotificationChannelUseCaseImpl implements DeleteNotificationChannelUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  execute(channelId: string): Promise<Result<void>> {
    return this.repository.deleteChannel(channelId);
  }
}

export class TestNotificationChannelUseCaseImpl implements TestNotificationChannelUseCase {
  constructor(private readonly repository: NotificationRepository) {}

  execute(channelId: string): Promise<Result<NotificationTestResultEntity>> {
    return this.repository.testChannel(channelId);
  }
}
