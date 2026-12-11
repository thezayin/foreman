"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useSystemHealthViewModel } from "@/features/health/presentation/viewmodel/useSystemHealthViewModel";

const PLANNED_SCREENS = [
  { label: "1. Agent Inventory & Kill Switch", href: "/agents", ready: true },
  { label: "2. Plain-English Policy Studio", href: "/policies", ready: true },
  { label: "3. Human Approvals Queue", href: "/approvals", ready: true },
  { label: "4. Spend & Budget Governance", href: "#", ready: false },
  { label: "5. One-Click Audit Reports", href: "#", ready: false },
] as const;

export function SystemHealthView() {
  const { state, dispatch, pendingAction, consumeAction } = useSystemHealthViewModel();
  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );

  useEffect(() => {
    if (!pendingAction) {
      return;
    }
    if (pendingAction.type === "SHOW_TOAST") {
      setToast({ message: pendingAction.message, level: pendingAction.level });
      const timer = setTimeout(() => setToast(null), 3500);
      consumeAction();
      return () => clearTimeout(timer);
    }
  }, [pendingAction, consumeAction]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            Sprint 3 · Human Approvals &amp; OPA Control Plane Active
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Foreman Governance Console
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Vendor-neutral policy enforcement, credential brokering, and tamper-evident audit
            trail for AI agents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/agents"
            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-emerald-500"
          >
            Agents &amp; Vault
          </Link>
          <Link
            href="/policies"
            className="rounded-lg bg-purple-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-purple-500"
          >
            Policy Studio
          </Link>
          <Link
            href="/approvals"
            className="rounded-lg bg-amber-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-amber-500"
          >
            Approvals Queue
          </Link>
          <button
            type="button"
            onClick={() => dispatch({ type: "REFRESH_SYSTEM_HEALTH" })}
            disabled={state.isLoading}
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {state.isLoading ? "Checking..." : "Refresh"}
          </button>
        </div>
      </header>

      {toast && (
        <div
          className={`mt-6 rounded-lg border px-4 py-3 text-sm ${
            toast.level === "error"
              ? "border-rose-500/40 bg-rose-950/50 text-rose-200"
              : "border-emerald-500/40 bg-emerald-950/50 text-emerald-200"
          }`}
        >
          {toast.message}
        </div>
      )}

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        {state.services.map((svc) => {
          const isHealthy = svc.status === "healthy";
          return (
            <div
              key={svc.serviceKey}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    {svc.serviceKey === "gateway" ? "Data Plane (Go)" : "Control Plane (FastAPI)"}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-white">{svc.serviceName}</h2>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                    isHealthy
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "bg-rose-500/15 text-rose-400"
                  }`}
                >
                  {svc.status}
                </span>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Residency Region</span>
                  <span className="font-mono text-slate-200">{svc.region}</span>
                </div>
                {svc.dependencies.map((dep) => (
                  <div key={dep.name} className="flex justify-between text-slate-400">
                    <span>Dependency: {dep.name}</span>
                    <span
                      className={`font-mono ${
                        dep.healthy ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {dep.healthy ? `${dep.detail} (${dep.latencyMs}ms)` : dep.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="mt-10 rounded-xl border border-slate-800 bg-slate-900/40 p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Console Screens (5 Customer Views)
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PLANNED_SCREENS.map((screen) =>
            screen.ready ? (
              <Link
                key={screen.label}
                href={screen.href}
                className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-950/20 px-4 py-3 text-sm font-medium text-emerald-300 transition hover:bg-emerald-950/40"
              >
                <span>{screen.label}</span>
                <span className="text-xs uppercase">Live</span>
              </Link>
            ) : (
              <div
                key={screen.label}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm text-slate-500"
              >
                <span>{screen.label}</span>
                <span className="text-xs">Queued</span>
              </div>
            ),
          )}
        </div>
      </section>
    </main>
  );
}
