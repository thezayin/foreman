export type NotificationsAction = {
  readonly type: "SHOW_TOAST";
  readonly level: "info" | "error";
  readonly message: string;
};
