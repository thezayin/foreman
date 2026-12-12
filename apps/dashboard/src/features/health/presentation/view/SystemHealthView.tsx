"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useSystemHealthViewModel } from "@/features/health/presentation/viewmodel/useSystemHealthViewModel";
import { SessionRoleBar } from "@/features/team/presentation/view/SessionRoleBar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const CUSTOMER_SCREENS = [
  { label: "1. Agent Inventory & Kill Switch", href: "/agents" },
  { label: "2. Plain-English Policy Studio", href: "/policies" },
  { label: "3. Human Approvals Queue", href: "/approvals" },
  { label: "4. Spend & Budget Governance", href: "/budgets" },
  { label: "5. One-Click Audit Reports", href: "/audit" },
  { label: "6. Approval Notifications", href: "/notifications" },
  { label: "7. Team RBAC & KMS", href: "/team" },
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
    <main className={`${jakarta.className} min-h-screen bg-white text-black`}>
      <div className="mx-auto max-w-[1140px] px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/welcome"
                className="inline-flex items-center gap-2 rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-extrabold text-black transition hover:bg-[#B7A8FF]/50"
              >
                <span className="h-2 w-2 rounded-full bg-[#1860F0]" />
                foreman · Product Overview
              </Link>
              <span className="rounded-full bg-[#FFE97A] px-3 py-1 text-xs font-extrabold text-black">
                All 7 Governance Screens Live · Control &amp; Data Plane Active
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.02em] text-black sm:text-4xl">
              Foreman Governance Console
            </h1>
            <p className="mt-1.5 text-sm text-neutral-600">
              Vendor-neutral policy enforcement, credential brokering, budget caps, and
              tamper-evident audit trail for AI agents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/agents"
              className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#F3F1FF]"
            >
              Agents
            </Link>
            <Link
              href="/policies"
              className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#F3F1FF]"
            >
              Policies
            </Link>
            <Link
              href="/approvals"
              className="rounded-full bg-[#FFE97A] px-4 py-2 text-xs font-extrabold text-black transition hover:bg-amber-300"
            >
              Approvals
            </Link>
            <Link
              href="/budgets"
              className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#F3F1FF]"
            >
              Budgets
            </Link>
            <Link
              href="/audit"
              className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#F3F1FF]"
            >
              Audit
            </Link>
            <button
              type="button"
              onClick={() => dispatch({ type: "REFRESH_SYSTEM_HEALTH" })}
              disabled={state.isLoading}
              className="rounded-full bg-[#1860F0] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
            >
              {state.isLoading ? "Checking..." : "Refresh"}
            </button>
          </div>
        </header>

        <SessionRoleBar />

        {toast && (
          <div
            className={`mt-6 rounded-2xl border px-4 py-3 text-sm font-medium ${
              toast.level === "error"
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : "border-emerald-300 bg-emerald-50 text-emerald-900"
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
                className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6 shadow-xs"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                      {svc.serviceKey === "gateway"
                        ? "Data Plane (Go)"
                        : "Control Plane (FastAPI)"}
                    </p>
                    <h2 className="mt-1 text-xl font-extrabold text-black">
                      {svc.serviceName}
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-3.5 py-1 text-xs font-extrabold uppercase ${
                      isHealthy
                        ? "bg-emerald-100 text-emerald-900"
                        : "bg-rose-100 text-rose-900"
                    }`}
                  >
                    {svc.status}
                  </span>
                </div>

                <div className="mt-5 space-y-2.5 border-t border-black/10 pt-4 text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>Residency Region</span>
                    <span className="font-mono font-semibold text-black">{svc.region}</span>
                  </div>
                  {svc.dependencies.map((dep) => (
                    <div key={dep.name} className="flex justify-between text-neutral-600">
                      <span>Dependency: {dep.name}</span>
                      <span
                        className={`font-mono font-semibold ${
                          dep.healthy ? "text-emerald-700" : "text-rose-700"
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

        <section className="mt-10 rounded-[24px] border border-black/10 bg-[#F3F1FF]/60 p-6">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">
            Console Screens
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CUSTOMER_SCREENS.map((screen) => (
              <Link
                key={screen.label}
                href={screen.href}
                className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-4 py-3.5 text-sm font-bold text-black transition hover:border-[#1860F0] hover:bg-[#F3F1FF]"
              >
                <span>{screen.label}</span>
                <span className="rounded-full bg-[#FFE97A] px-2.5 py-0.5 text-[11px] font-extrabold text-black uppercase">
                  Live
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
