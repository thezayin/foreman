"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { AuditDecision } from "@/features/audit/domain/entities/AuditEntity";
import { useAuditReportsViewModel } from "@/features/audit/presentation/viewmodel/useAuditReportsViewModel";

const DECISION_FILTERS: readonly (AuditDecision | "ALL")[] = [
  "ALL",
  "ALLOW",
  "HOLD",
  "BLOCK",
  "APPROVE",
  "REJECT",
];

export function AuditReportsView() {
  const { state, dispatch, pendingAction, consumeAction } = useAuditReportsViewModel();
  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );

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
    if (pendingAction.type === "DOWNLOAD_FILE") {
      const blob = new Blob([pendingAction.file.content], {
        type: pendingAction.file.mimeType,
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = pendingAction.file.filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      setToast({
        message: `Downloaded ${pendingAction.file.filename}`,
        level: "info",
      });
      const timer = setTimeout(() => setToast(null), 3500);
      consumeAction();
      return () => clearTimeout(timer);
    }
  }, [pendingAction, consumeAction]);

  const verification = state.verification;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
            Sprint 4 · Screen 5 · Cryptographic Hash Chain &amp; Compliance Export
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Tamper-Evident Audit Reports
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Append-only SHA-256 hash-chained ledger of every AI agent action, policy verdict,
            and human approval decision.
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
            href="/budgets"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Budgets
          </Link>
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

      {verification && (
        <section
          className={`mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5 ${
            verification.valid
              ? "border-emerald-500/40 bg-emerald-950/20"
              : "border-rose-500/50 bg-rose-950/30"
          }`}
        >
          <div>
            <p
              className={`text-xs font-bold uppercase tracking-wider ${
                verification.valid ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {verification.valid
                ? "SHA-256 Hash Chain Verified — Zero Tampering Detected"
                : `Hash Chain Integrity Alert at Sequence #${verification.brokenAtSequence ?? "?"}`}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-300">
              Verified Events: {verification.totalEvents} &middot; Genesis:{" "}
              {verification.genesisPrevHash} &middot; Head:{" "}
              {verification.latestEventHash
                ? `${verification.latestEventHash.slice(0, 16)}...`
                : "EMPTY"}
            </p>
            {verification.failureReason && (
              <p className="mt-1 text-xs text-rose-200">{verification.failureReason}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={state.isExporting}
              onClick={() =>
                dispatch({ type: "EXPORT_COMPLIANCE_REPORT", format: "csv" })
              }
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              Export CSV Report
            </button>
            <button
              type="button"
              disabled={state.isExporting}
              onClick={() =>
                dispatch({ type: "EXPORT_COMPLIANCE_REPORT", format: "json" })
              }
              className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              Export JSON Bundle
            </button>
            <button
              type="button"
              disabled={state.isLoading}
              onClick={() => dispatch({ type: "LOAD_AUDIT_LEDGER" })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Re-Verify Chain
            </button>
          </div>
        </section>
      )}

      <section className="mt-6 flex flex-wrap items-center gap-2">
        {DECISION_FILTERS.map((filter) => {
          const active = state.decisionFilter === filter;
          return (
            <button
              key={filter}
              type="button"
              onClick={() =>
                dispatch({ type: "CHANGE_DECISION_FILTER", decisionFilter: filter })
              }
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition ${
                active
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              {filter}
            </button>
          );
        })}
      </section>

      <section className="mt-4 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        {state.events.length === 0 ? (
          <p className="text-sm text-slate-400">
            No audit events recorded for this filter yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 uppercase text-slate-400">
                <tr>
                  <th className="py-3 pr-3">Seq</th>
                  <th className="py-3 pr-3">Decision</th>
                  <th className="py-3 pr-3">Agent</th>
                  <th className="py-3 pr-3">Target / Tool</th>
                  <th className="py-3 pr-3">Cost</th>
                  <th className="py-3 pr-3">Reason</th>
                  <th className="py-3 pr-3">Hash Link</th>
                  <th className="py-3 text-right">Timestamp (UTC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {state.events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-3 pr-3 font-mono text-slate-400">#{ev.sequenceNum}</td>
                    <td className="py-3 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                          ev.decision === "ALLOW" || ev.decision === "APPROVE"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : ev.decision === "HOLD"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-rose-500/20 text-rose-400"
                        }`}
                      >
                        {ev.decision}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-medium text-white">{ev.agentName}</td>
                    <td className="py-3 pr-3 font-mono text-slate-300">
                      {ev.targetSystem} &middot; {ev.toolName}
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-300">
                      ${ev.estimatedCostUsd.toFixed(4)}
                    </td>
                    <td className="max-w-xs truncate py-3 pr-3 text-slate-300" title={ev.reason ?? ""}>
                      {ev.reason ?? "—"}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[11px] text-slate-400">
                      {ev.prevHash.slice(0, 7)} &rarr; {ev.eventHash.slice(0, 7)}
                    </td>
                    <td className="py-3 text-right font-mono text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
