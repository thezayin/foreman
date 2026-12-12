export type TeamAction = {
  readonly type: "SHOW_TOAST";
  readonly level: "info" | "error";
  readonly message: string;
};
