export type SystemHealthIntent =
  | { readonly type: "LOAD_SYSTEM_HEALTH" }
  | { readonly type: "REFRESH_SYSTEM_HEALTH" };
