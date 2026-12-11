"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { AgentBudgetSummaryEntity } from "@/features/budgets/domain/entities/BudgetEntity";
import { useSpendGovernanceViewModel } from "@/features/budgets/presentation/viewmodel/useSpendGovernanceViewModel";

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
      dailyDrafts[agent.agentId] !== undefined
        ? dailyDrafts[agent.agentId]
        : agent.dailyBudgetUsd !== null
          ? String(agent.dailyBudgetUsd)
          : "";
    const rawMonthly =
      monthlyDrafts[agent.agentId] !== undefined
        ? monthlyDrafts[agent.agentId]
        : agent.monthlyBudgetUsd !== null
          ? String(agent.monthlyBudgetUsd)
          : "";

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
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-medium text-cyan-300">
            Sprint 4 · Screen 4 · Spend Metering &amp; Hard Budget Caps
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Spend &amp; Budget Governance
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Real-time cost metering enforced in the Go data plane. Agents exceeding daily or
            monthly caps are blocked with HTTP 429 before upstream execution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            &larr; Telemetry
          </Link>
          <Link
            href="/agents"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Agents
          </Link>
          <Link
            href="/policies"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Policies
          </Link>
          <Link
            href="/approvals"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Approvals
          </Link>
          <Link
            href="/audit"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Audit Reports
          </Link>
          <button
            type="button"
            onClick={() => dispatch({ type: "LOAD_SPEND_OVERVIEW" })}
            disabled={state.isLoading}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
          >
            {state.isLoading ? "Refreshing..." : "Refresh"}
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

      {state.errorBanner && (
        <div className="mt-6 rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {state.errorBanner}
        </div>
      )}

      {overview && (
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Daily Settled Spend (UTC)
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-white">
              ${overview.totalDailySpentUsd.toFixed(4)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Allocated daily caps: ${overview.totalDailyCapUsd.toFixed(2)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Monthly Settled Spend (UTC)
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-white">
              ${overview.totalMonthlySpentUsd.toFixed(4)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Allocated monthly caps: ${overview.totalMonthlyCapUsd.toFixed(2)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">Governed Agents</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-cyan-300">
              {overview.agents.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">Active &amp; paused identities</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Gateway Enforcement
            </p>
            <p className="mt-2 font-mono text-2xl font-semibold text-emerald-400">
              HTTP 429
            </p>
            <p className="mt-1 text-xs text-slate-500">Hard pre-flight budget circuit breaker</p>
          </div>
        </section>
      )}

      <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <h2 className="text-lg font-semibold text-white">Per-Agent Spend &amp; Budget Caps</h2>
        <p className="mt-1 text-xs text-slate-400">
          Leave a cap blank for uncapped execution, or set a USD limit and click Save Cap.
        </p>

        {!overview || overview.agents.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            No agents registered yet. Register an agent in{" "}
            <Link href="/agents" className="text-cyan-300 underline">
              Agents &amp; Vault
            </Link>{" "}
            to configure spend limits.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Agent</th>
                  <th className="py-3 pr-4">Daily Spend / Utilization</th>
                  <th className="py-3 pr-4">Monthly Spend</th>
                  <th className="py-3 pr-4">Allowed / Blocked</th>
                  <th className="py-3 pr-4">Daily Cap ($)</th>
                  <th className="py-3 pr-4">Monthly Cap ($)</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {overview.agents.map((agent) => {
                  const dailyInput =
                    dailyDrafts[agent.agentId] !== undefined
                      ? dailyDrafts[agent.agentId]
                      : agent.dailyBudgetUsd !== null
                        ? String(agent.dailyBudgetUsd)
                        : "";
                  const monthlyInput =
                    monthlyDrafts[agent.agentId] !== undefined
                      ? monthlyDrafts[agent.agentId]
                      : agent.monthlyBudgetUsd !== null
                        ? String(agent.monthlyBudgetUsd)
                        : "";
                  const isSaving = state.savingAgentId === agent.agentId;

                  return (
                    <tr key={agent.agentId}>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-white">{agent.agentName}</p>
                        <p className="text-xs text-slate-400">{agent.teamName}</p>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-200">
                        ${agent.dailySpentUsd.toFixed(4)}
                        {agent.dailyUtilizationPct !== null && (
                          <span className="ml-2 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[11px] text-cyan-300">
                            {agent.dailyUtilizationPct}%
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-200">
                        ${agent.monthlySpentUsd.toFixed(4)}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs">
                        <span className="text-emerald-400">{agent.allowedRequestsCount}</span>
                        {" / "}
                        <span className="text-rose-400">{agent.blockedRequestsCount}</span>
                      </td>
                      <td className="py-3.5 pr-4">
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
                          className="w-28 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                        />
                      </td>
                      <td className="py-3.5 pr-4">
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
                          className="w-28 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-cyan-500 focus:outline-none"
                        />
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => onSaveBudget(agent)}
                          className="rounded bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-cyan-500 disabled:opacity-50"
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
    </main>
  );
}
