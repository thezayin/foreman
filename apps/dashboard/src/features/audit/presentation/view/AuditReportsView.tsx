"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AuditDecision } from "@/features/audit/domain/entities/AuditEntity";
import { useAuditReportsViewModel } from "@/features/audit/presentation/viewmodel/useAuditReportsViewModel";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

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
    <main className={`${jakarta.className} min-h-screen bg-white text-black`}>
      <div className="mx-auto max-w-[1140px] px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <span className="inline-block rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-extrabold text-black">
              Screen 5 · Cryptographic Hash Chain &amp; Compliance Export
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] text-black">
              Tamper-Evident Audit Reports
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Append-only SHA-256 hash-chained ledger of every AI agent action, policy verdict,
              and human approval decision.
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
              href="/budgets"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Budgets
            </Link>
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

        {verification && (
          <section
            className={`mt-8 flex flex-wrap items-center justify-between gap-4 rounded-[24px] border p-5 ${
              verification.valid
                ? "border-black/10 bg-[#F3F1FF]/70"
                : "border-rose-300 bg-rose-50"
            }`}
          >
            <div>
              <p
                className={`text-xs font-extrabold uppercase tracking-wider ${
                  verification.valid ? "text-[#1860F0]" : "text-rose-800"
                }`}
              >
                {verification.valid
                  ? "SHA-256 Hash Chain Verified — Zero Tampering Detected"
                  : `Hash Chain Integrity Alert at Sequence #${verification.brokenAtSequence ?? "?"}`}
              </p>
              <p className="mt-1 font-mono text-xs text-neutral-700">
                Verified Events: {verification.totalEvents} &middot; Genesis:{" "}
                {verification.genesisPrevHash} &middot; Head:{" "}
                {verification.latestEventHash
                  ? `${verification.latestEventHash.slice(0, 16)}...`
                  : "EMPTY"}
              </p>
              {verification.failureReason && (
                <p className="mt-1 text-xs font-medium text-rose-800">
                  {verification.failureReason}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={state.isExporting}
                onClick={() =>
                  dispatch({ type: "EXPORT_COMPLIANCE_REPORT", format: "csv" })
                }
                className="rounded-full bg-black px-4 py-2 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-50"
              >
                Export CSV Report
              </button>
              <button
                type="button"
                disabled={state.isExporting}
                onClick={() =>
                  dispatch({ type: "EXPORT_COMPLIANCE_REPORT", format: "json" })
                }
                className="rounded-full bg-[#1860F0] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
              >
                Export JSON Bundle
              </button>
              <button
                type="button"
                disabled={state.isLoading}
                onClick={() => dispatch({ type: "LOAD_AUDIT_LEDGER" })}
                className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black hover:bg-[#FAFAFC]"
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
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold uppercase transition ${
                  active
                    ? "bg-[#FFE97A] text-black"
                    : "border border-black/10 bg-[#FAFAFC] text-neutral-700 hover:bg-[#F3F1FF]"
                }`}
              >
                {filter}
              </button>
            );
          })}
        </section>

        <section className="mt-4 rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6">
          {state.events.length === 0 ? (
            <p className="text-sm text-neutral-600">
              No audit events recorded for this filter yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-black/10 bg-[#FAFAFC] font-extrabold uppercase text-neutral-500">
                  <tr>
                    <th className="py-3 px-3">Seq</th>
                    <th className="py-3 px-3">Decision</th>
                    <th className="py-3 px-3">Agent</th>
                    <th className="py-3 px-3">Target / Tool</th>
                    <th className="py-3 px-3">Cost</th>
                    <th className="py-3 px-3">Reason</th>
                    <th className="py-3 px-3">Hash Link</th>
                    <th className="py-3 px-3 text-right">Timestamp (UTC)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {state.events.map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-3 px-3 font-mono text-neutral-500">#{ev.sequenceNum}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${
                            ev.decision === "ALLOW" || ev.decision === "APPROVE"
                              ? "bg-emerald-100 text-emerald-900"
                              : ev.decision === "HOLD"
                                ? "bg-[#FFE97A] text-black"
                                : "bg-rose-100 text-rose-900"
                          }`}
                        >
                          {ev.decision}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold text-black">{ev.agentName}</td>
                      <td className="py-3 px-3 font-mono text-neutral-700">
                        {ev.targetSystem} &middot; {ev.toolName}
                      </td>
                      <td className="py-3 px-3 font-mono font-semibold text-black">
                        ${ev.estimatedCostUsd.toFixed(4)}
                      </td>
                      <td className="max-w-xs truncate py-3 px-3 text-neutral-700" title={ev.reason ?? ""}>
                        {ev.reason ?? "—"}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-neutral-500">
                        {ev.prevHash.slice(0, 7)} &rarr; {ev.eventHash.slice(0, 7)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-neutral-500">
                        {new Date(ev.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
