"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { getForemanSession, SESSION_CHANGED_EVENT } from "@/core/auth/sessionStore";
import { getAppEnvConfig } from "@/core/config/env";

export interface AuthModeState {
  readonly loaded: boolean;
  readonly appEnv: string;
  readonly devHeaderAuthEnabled: boolean;
  readonly passwordLoginEnabled: boolean;
}

const AuthModeContext = createContext<AuthModeState>({
  loaded: false,
  appEnv: "local",
  devHeaderAuthEnabled: true,
  passwordLoginEnabled: true,
});

export function useAuthMode(): AuthModeState {
  return useContext(AuthModeContext);
}

const PUBLIC_PATHS = new Set(["/login", "/welcome"]);

export function AuthGuardProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authMode, setAuthMode] = useState<AuthModeState>({
    loaded: false,
    appEnv: "local",
    devHeaderAuthEnabled: true,
    passwordLoginEnabled: true,
  });

  useEffect(() => {
    let active = true;
    const env = getAppEnvConfig();
    const baseUrl = env.controlPlaneBaseUrl.replace(/\/+$/, "");

    fetch(`${baseUrl}/v1/auth/mode`)
      .then(async (res) => {
        if (!res.ok) {
          return null;
        }
        return (await res.json()) as {
          app_env?: string;
          dev_header_auth_enabled?: boolean;
          password_login_enabled?: boolean;
        };
      })
      .then((data) => {
        if (!active) {
          return;
        }
        if (data) {
          setAuthMode({
            loaded: true,
            appEnv: data.app_env ?? "local",
            devHeaderAuthEnabled: Boolean(data.dev_header_auth_enabled),
            passwordLoginEnabled: data.password_login_enabled !== false,
          });
        } else {
          setAuthMode((prev) => ({ ...prev, loaded: true }));
        }
      })
      .catch(() => {
        if (active) {
          setAuthMode((prev) => ({ ...prev, loaded: true }));
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!authMode.loaded) {
      return;
    }
    const checkSession = () => {
      const isPublic = PUBLIC_PATHS.has(pathname ?? "");
      if (!authMode.devHeaderAuthEnabled && !isPublic) {
        const session = getForemanSession();
        if (!session.accessToken) {
          router.replace("/login");
        }
      }
    };
    checkSession();
    window.addEventListener(SESSION_CHANGED_EVENT, checkSession);
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, checkSession);
  }, [authMode.loaded, authMode.devHeaderAuthEnabled, pathname, router]);

  return <AuthModeContext.Provider value={authMode}>{children}</AuthModeContext.Provider>;
}
