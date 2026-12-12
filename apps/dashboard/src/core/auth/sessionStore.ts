import { getAppEnvConfig } from "@/core/config/env";

export type ForemanRole = "admin" | "approver" | "auditor" | "viewer";

export interface ForemanSessionState {
  readonly tenantId: string;
  readonly email: string;
  readonly role: ForemanRole;
  readonly accessToken: string | null;
}

const STORAGE_KEY = "foreman.console.session.v1";
export const SESSION_CHANGED_EVENT = "foreman:session-changed";

export function getDefaultForemanSession(): ForemanSessionState {
  const env = getAppEnvConfig();
  return {
    tenantId: env.defaultTenantId,
    email: "operator@acme.co.uk",
    role: "admin",
    accessToken: null,
  };
}

export function getForemanSession(): ForemanSessionState {
  const fallback = getDefaultForemanSession();
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<ForemanSessionState>;
    const validRoles: readonly ForemanRole[] = ["admin", "approver", "auditor", "viewer"];
    const role: ForemanRole =
      parsed.role && validRoles.includes(parsed.role) ? parsed.role : fallback.role;
    return {
      tenantId:
        typeof parsed.tenantId === "string" && parsed.tenantId.trim().length > 0
          ? parsed.tenantId.trim()
          : fallback.tenantId,
      email:
        typeof parsed.email === "string" && parsed.email.trim().length > 0
          ? parsed.email.trim()
          : fallback.email,
      role,
      accessToken:
        typeof parsed.accessToken === "string" && parsed.accessToken.trim().length > 0
          ? parsed.accessToken.trim()
          : null,
    };
  } catch {
    return fallback;
  }
}

export function saveForemanSession(nextSession: ForemanSessionState): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
  window.dispatchEvent(new CustomEvent(SESSION_CHANGED_EVENT, { detail: nextSession }));
}
