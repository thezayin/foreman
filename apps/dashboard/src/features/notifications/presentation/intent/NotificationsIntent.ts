import {
  CreateNotificationChannelCommand,
  UpdateNotificationChannelCommand,
} from "@/features/notifications/domain/entities/NotificationChannelEntity";

export type NotificationsIntent =
  | { readonly type: "LOAD_CHANNELS" }
  | { readonly type: "CREATE_CHANNEL"; readonly command: CreateNotificationChannelCommand }
  | { readonly type: "UPDATE_CHANNEL"; readonly command: UpdateNotificationChannelCommand }
  | { readonly type: "DELETE_CHANNEL"; readonly channelId: string }
  | { readonly type: "TEST_CHANNEL"; readonly channelId: string }
  | { readonly type: "DISMISS_SECRET_BANNER" };
