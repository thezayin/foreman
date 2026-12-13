"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  ForemanRole,
  getForemanSession,
  saveForemanSession,
  SESSION_CHANGED_EVENT,
} from "@/core/auth/sessionStore";

interface SessionRoleBarProps {
  onSessionChange?: () => void;
}

const ROLES: readonly ForemanRole[] = ["admin", "approver", "auditor", "viewer"];

export function SessionRoleBar({ onSessionChange }: SessionRoleBarProps) {
  const [role, setRole] = useState<ForemanRole>("admin");
  const [email, setEmail] = useState("operator@acme.co.uk");
  const [hasJwt, setHasJwt] = useState(false);

  useEffect(() => {
    const sync = () => {
      const session = getForemanSession();
      setRole(session.role);
      setEmail(session.email);
      setHasJwt(Boolean(session.accessToken));
    };
    sync();
    window.addEventListener(SESSION_CHANGED_EVENT, sync);
    return () => window.removeEventListener(SESSION_CHANGED_EVENT, sync);
  }, []);

  function handleRoleChange(nextRole: ForemanRole) {
    const current = getForemanSession();
    saveForemanSession({
      ...current,
      role: nextRole,
    });
    setRole(nextRole);
    onSessionChange?.();
  }

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#F3F1FF]/70 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-semibold uppercase tracking-wider text-neutral-500">
          Active Session:
        </span>
        <span className="font-mono font-semibold text-black">{email}</span>
        <span className="rounded-full bg-[#FFE97A] px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-black">
          {hasJwt ? "JWT Bearer" : "Dev Header"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <label htmlFor="active-rbac-role" className="font-semibold text-neutral-600">
          Simulated Role:
        </label>
        <select
          id="active-rbac-role"
          value={role}
          onChange={(e) => handleRoleChange(e.target.value as ForemanRole)}
          className="rounded-full border border-black/15 bg-white px-3 py-1 font-mono text-xs font-bold text-black focus:border-[#1860F0] focus:outline-none"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <Link
          href="/team"
          className="rounded-full bg-black px-3.5 py-1.5 font-bold text-white transition hover:bg-neutral-800"
        >
          Manage Team &amp; JWT &rarr;
        </Link>
      </div>
    </div>
  );
}
