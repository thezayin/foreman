import { NotificationChannelEntity } from "@/features/notifications/domain/entities/NotificationChannelEntity";

export interface NotificationsState {
  readonly isLoading: boolean;
  readonly isCreating: boolean;
  readonly busyChannelId: string | null;
  readonly channels: readonly NotificationChannelEntity[];
  readonly newlyCreatedSecret: { readonly channelName: string; readonly secret: string } | null;
  readonly errorBanner: string | null;
}

export const initialNotificationsState: NotificationsState = {
  isLoading: false,
  isCreating: false,
  busyChannelId: null,
  channels: [],
  newlyCreatedSecret: null,
  errorBanner: null,
};
