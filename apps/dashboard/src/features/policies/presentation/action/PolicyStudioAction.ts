export type PolicyStudioAction = {
  readonly type: "SHOW_TOAST";
  readonly message: string;
  readonly level: "info" | "error";
};
