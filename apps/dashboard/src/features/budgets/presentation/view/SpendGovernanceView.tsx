"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AgentBudgetSummaryEntity } from "@/features/budgets/domain/entities/BudgetEntity";
import { useSpendGovernanceViewModel } from "@/features/budgets/presentation/viewmodel/useSpendGovernanceViewModel";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export function SpendGovernanceView() {
  const { state, dispatch, pendingAction, consumeAction } = useSpendGovernanceViewModel();

  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );
  const [dailyDrafts, setDailyDrafts] = useState<Record<string, string>>({});
  const [monthlyDrafts, setMonthlyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!pendingAction) {
      return;
    }
    if (pendingAction.type === "SHOW_TOAST") {
      setToast({ message: pendingAction.message, level: pendingAction.level });
      const timer = setTimeout(() => setToast(null), 4000);
      consumeAction();
      return () => clearTimeout(timer);
    }
  }, [pendingAction, consumeAction]);

  function onSaveBudget(agent: AgentBudgetSummaryEntity) {
    const rawDaily =
      dailyDrafts[agent.agentId] ??
      (agent.dailyBudgetUsd !== null ? String(agent.dailyBudgetUsd) : "");
    const rawMonthly =
      monthlyDrafts[agent.agentId] ??
      (agent.monthlyBudgetUsd !== null ? String(agent.monthlyBudgetUsd) : "");

    const parsedDaily = rawDaily.trim() === "" ? null : Number.parseFloat(rawDaily);
    const parsedMonthly = rawMonthly.trim() === "" ? null : Number.parseFloat(rawMonthly);

    if (parsedDaily !== null && !Number.isFinite(parsedDaily)) {
      setToast({ message: "Daily cap must be a valid number or blank.", level: "error" });
      return;
    }
    if (parsedMonthly !== null && !Number.isFinite(parsedMonthly)) {
      setToast({ message: "Monthly cap must be a valid number or blank.", level: "error" });
      return;
    }

    dispatch({
      type: "UPDATE_AGENT_BUDGET",
      command: {
        agentId: agent.agentId,
        dailyBudgetUsd: parsedDaily,
        monthlyBudgetUsd: parsedMonthly,
      },
    });
  }

  const overview = state.overview;

  return (
    <main className={`${jakarta.className} min-h-screen bg-white text-black`}>
      <div className="mx-auto max-w-[1140px] px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <span className="inline-block rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-extrabold text-black">
              Screen 4 · Spend Metering &amp; Hard Budget Caps
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] text-black">
              Spend &amp; Budget Governance
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Real-time cost metering enforced in the Go data plane. Agents exceeding daily or
              monthly caps are blocked with HTTP 429 before upstream execution.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              &larr; Telemetry
            </Link>
            <Link
              href="/agents"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Agents
            </Link>
            <Link
              href="/policies"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Policies
            </Link>
            <Link
              href="/approvals"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Approvals
            </Link>
            <Link
              href="/audit"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Audit Reports
            </Link>
            <Link
              href="/notifications"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Notifications
            </Link>
            <button
              type="button"
              onClick={() => dispatch({ type: "LOAD_SPEND_OVERVIEW" })}
              disabled={state.isLoading}
              className="rounded-full bg-[#1860F0] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
            >
              {state.isLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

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

        {state.errorBanner && (
          <div className="mt-6 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
            {state.errorBanner}
          </div>
        )}

        {overview && (
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[20px] border border-black/10 bg-[#FAFAFC] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Daily Settled Spend (UTC)
              </p>
              <p className="mt-2 font-mono text-2xl font-extrabold text-black">
                ${overview.totalDailySpentUsd.toFixed(4)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Allocated daily caps: ${overview.totalDailyCapUsd.toFixed(2)}
              </p>
            </div>

            <div className="rounded-[20px] border border-black/10 bg-[#F3F1FF]/60 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Monthly Settled Spend (UTC)
              </p>
              <p className="mt-2 font-mono text-2xl font-extrabold text-black">
                ${overview.totalMonthlySpentUsd.toFixed(4)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Allocated monthly caps: ${overview.totalMonthlyCapUsd.toFixed(2)}
              </p>
            </div>

            <div className="rounded-[20px] border border-black/10 bg-[#FAFAFC] p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                Governed Agents
              </p>
              <p className="mt-2 font-mono text-2xl font-extrabold text-[#1860F0]">
                {overview.agents.length}
              </p>
              <p className="mt-1 text-xs text-neutral-500">Active &amp; paused identities</p>
            </div>

            <div className="rounded-[20px] border border-black/10 bg-[#FFE97A] p-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-black/75">
                Gateway Enforcement
              </p>
              <p className="mt-2 font-mono text-2xl font-extrabold text-black">HTTP 429</p>
              <p className="mt-1 text-xs font-medium text-black/75">
                Hard pre-flight budget circuit breaker
              </p>
            </div>
          </section>
        )}

        <section className="mt-8 rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6">
          <h2 className="text-lg font-extrabold text-black">Per-Agent Spend &amp; Budget Caps</h2>
          <p className="mt-1 text-xs text-neutral-600">
            Leave a cap blank for uncapped execution, or set a USD limit and click Save Cap.
          </p>

          {!overview || overview.agents.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-600">
              No agents registered yet. Register an agent in{" "}
              <Link href="/agents" className="font-bold text-[#1860F0] underline">
                Agents &amp; Vault
              </Link>{" "}
              to configure spend limits.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-black/10 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/10 bg-[#FAFAFC] text-xs font-extrabold uppercase text-neutral-500">
                  <tr>
                    <th className="py-3 px-4">Agent</th>
                    <th className="py-3 px-4">Daily Spend / Utilization</th>
                    <th className="py-3 px-4">Monthly Spend</th>
                    <th className="py-3 px-4">Allowed / Blocked</th>
                    <th className="py-3 px-4">Daily Cap ($)</th>
                    <th className="py-3 px-4">Monthly Cap ($)</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {overview.agents.map((agent) => {
                    const dailyInput =
                      dailyDrafts[agent.agentId] ??
                      (agent.dailyBudgetUsd !== null ? String(agent.dailyBudgetUsd) : "");
                    const monthlyInput =
                      monthlyDrafts[agent.agentId] ??
                      (agent.monthlyBudgetUsd !== null ? String(agent.monthlyBudgetUsd) : "");
                    const isSaving = state.savingAgentId === agent.agentId;

                    return (
                      <tr key={agent.agentId}>
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-black">{agent.agentName}</p>
                          <p className="text-xs text-neutral-500">{agent.teamName}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-black">
                          ${agent.dailySpentUsd.toFixed(4)}
                          {agent.dailyUtilizationPct !== null && (
                            <span className="ml-2 rounded-full bg-[#F3F1FF] px-2 py-0.5 text-[11px] font-bold text-black">
                              {agent.dailyUtilizationPct}%
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-black">
                          ${agent.monthlySpentUsd.toFixed(4)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-bold">
                          <span className="text-emerald-700">{agent.allowedRequestsCount}</span>
                          {" / "}
                          <span className="text-rose-700">{agent.blockedRequestsCount}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Uncapped"
                            value={dailyInput}
                            onChange={(e) =>
                              setDailyDrafts((prev) => ({
                                ...prev,
                                [agent.agentId]: e.target.value,
                              }))
                            }
                            className="w-28 rounded-xl border border-black/15 bg-white px-2.5 py-1.5 font-mono text-xs text-black focus:border-[#1860F0] focus:outline-none"
                          />
                        </td>
                        <td className="py-3.5 px-4">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Uncapped"
                            value={monthlyInput}
                            onChange={(e) =>
                              setMonthlyDrafts((prev) => ({
                                ...prev,
                                [agent.agentId]: e.target.value,
                              }))
                            }
                            className="w-28 rounded-xl border border-black/15 bg-white px-2.5 py-1.5 font-mono text-xs text-black focus:border-[#1860F0] focus:outline-none"
                          />
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={isSaving}
                            onClick={() => onSaveBudget(agent)}
                            className="rounded-full bg-[#1860F0] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
                          >
                            {isSaving ? "Saving..." : "Save Cap"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
