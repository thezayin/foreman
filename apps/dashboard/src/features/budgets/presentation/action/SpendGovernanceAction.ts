export type SpendGovernanceAction = {
  readonly type: "SHOW_TOAST";
  readonly message: string;
  readonly level: "info" | "error";
};
