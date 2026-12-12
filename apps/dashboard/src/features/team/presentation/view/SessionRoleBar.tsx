"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  ForemanRole,
  ForemanSessionState,
  getDefaultForemanSession,
  getForemanSession,
  saveForemanSession,
  SESSION_CHANGED_EVENT,
} from "@/core/auth/sessionStore";

const ROLES: readonly ForemanRole[] = ["admin", "approver", "auditor", "viewer"];

export function SessionRoleBar({ onSessionChange }: { readonly onSessionChange?: () => void }) {
  const [session, setSession] = useState<ForemanSessionState>(getDefaultForemanSession);

  useEffect(() => {
    setSession(getForemanSession());
    const sync = () => setSession(getForemanSession());
    window.addEventListener(SESSION_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, sync);
  }, []);

  function onRoleSelect(nextRole: ForemanRole) {
    const updated: ForemanSessionState = {
      ...session,
      role: nextRole,
      accessToken: null,
    };
    saveForemanSession(updated);
    setSession(updated);
    onSessionChange?.();
  }

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-semibold uppercase tracking-wider text-slate-400">
          Active Session:
        </span>
        <span className="font-mono text-slate-200">{session.email}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            session.accessToken
              ? "bg-emerald-500/20 text-emerald-300"
              : "bg-amber-500/20 text-amber-300"
          }`}
        >
          {session.accessToken ? "JWT Bearer" : "Dev Header"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="active-rbac-role" className="text-slate-400">
          Simulated Role:
        </label>
        <select
          id="active-rbac-role"
          value={session.role}
          onChange={(e) => onRoleSelect(e.target.value as ForemanRole)}
          className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <Link
          href="/team"
          className="rounded-lg border border-indigo-500/40 bg-indigo-950/40 px-3 py-1 font-semibold text-indigo-200 transition hover:bg-indigo-900/60"
        >
          Manage Team &amp; JWT &rarr;
        </Link>
      </div>
    </div>
  );
}
