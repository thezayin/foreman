"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ApprovalStatus } from "@/features/approvals/domain/entities/ApprovalTicketEntity";
import { useApprovalsQueueViewModel } from "@/features/approvals/presentation/viewmodel/useApprovalsQueueViewModel";

const FILTER_OPTIONS: readonly (ApprovalStatus | "all")[] = [
  "all",
  "pending",
  "approved",
  "rejected",
  "expired",
];

export function ApprovalsQueueView() {
  const { state, dispatch, pendingAction, consumeAction } = useApprovalsQueueViewModel();

  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );
  const [reviewerEmail, setReviewerEmail] = useState("operator@acme.co.uk");
  const [commentsByTicket, setCommentsByTicket] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!pendingAction) {
      return;
    }
    if (pendingAction.type === "SHOW_TOAST") {
      setToast({ message: pendingAction.message, level: pendingAction.level });
      const timer = setTimeout(() => setToast(null), 4500);
      consumeAction();
      return () => clearTimeout(timer);
    }
  }, [pendingAction, consumeAction]);

  const pendingCount = state.tickets.filter((t) => t.status === "pending").length;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
            Sprint 3 · Screen 3 · Human-in-the-Loop Approvals &amp; Idempotent Replay
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Human Approvals Queue
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Review actions held by OPA policies. Approving decrypts the AES-256-GCM payload in
            memory and replays it once upstream.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            &larr; Telemetry
          </Link>
          <Link
            href="/agents"
            className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Agents &amp; Vault
          </Link>
          <Link
            href="/policies"
            className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Policy Studio
          </Link>
          <Link
            href="/notifications"
            className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Notifications
          </Link>
          <button
            type="button"
            onClick={() => dispatch({ type: "LOAD_TICKETS" })}
            disabled={state.isLoading}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
          >
            {state.isLoading ? "Refreshing..." : "Refresh Queue"}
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

      <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((filter) => {
            const active = state.statusFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() =>
                  dispatch({ type: "CHANGE_STATUS_FILTER", statusFilter: filter })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase transition ${
                  active
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-950/70 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {filter}
                {filter === "pending" ? ` (${pendingCount})` : ""}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="reviewer-email" className="text-xs text-slate-400">
            Reviewer Identity:
          </label>
          <input
            id="reviewer-email"
            type="email"
            value={reviewerEmail}
            onChange={(e) => setReviewerEmail(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
          />
        </div>
      </section>

      <section className="mt-6 space-y-4">
        {state.tickets.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center">
            <p className="text-sm text-slate-300">No approval tickets match this filter.</p>
            <p className="mt-1 text-xs text-slate-500">
              When an agent triggers an OPA <code className="text-slate-300">HOLD</code> rule on{" "}
              <code className="text-slate-300">http://localhost:8080</code>, the held action
              appears here for human sign-off.
            </p>
          </div>
        ) : (
          state.tickets.map((ticket) => {
            const isPending = ticket.status === "pending";
            const isBusy = state.processingTicketId === ticket.id;
            const commentVal = commentsByTicket[ticket.id] ?? "";

            return (
              <article
                key={ticket.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                          ticket.status === "pending"
                            ? "bg-amber-500/20 text-amber-300"
                            : ticket.status === "approved"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {ticket.status}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-200">
                        {ticket.targetSystem} &middot; {ticket.httpMethod} {ticket.requestPath}
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        Tool: {ticket.toolName}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-200">
                      Agent <strong>{ticket.summary.agentName}</strong> (team:{" "}
                      <span className="font-mono text-slate-300">{ticket.summary.teamName}</span>)
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      Ticket ID: {ticket.id} &middot; Idempotency Key: {ticket.idempotencyKey}
                    </p>
                  </div>

                  <div className="text-right text-xs text-slate-400">
                    <p>Created: {new Date(ticket.createdAt).toLocaleString()}</p>
                    <p>Expires: {new Date(ticket.expiresAt).toLocaleString()}</p>
                  </div>
                </div>

                {ticket.summary.reasons.length > 0 && (
                  <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-2.5 text-xs text-amber-200">
                    <p className="font-semibold uppercase tracking-wider text-amber-300">
                      Policy Hold Reason(s)
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {ticket.summary.reasons.map((reason) => (
                        <li key={reason}>&bull; {reason}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {isPending ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                    <input
                      type="text"
                      placeholder="Optional audit note (e.g. Verified invoice #402)"
                      value={commentVal}
                      onChange={(e) =>
                        setCommentsByTicket((prev) => ({
                          ...prev,
                          [ticket.id]: e.target.value,
                        }))
                      }
                      className="min-w-[260px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          dispatch({
                            type: "REJECT_TICKET",
                            command: {
                              ticketId: ticket.id,
                              reviewerEmail,
                              comment: commentVal,
                            },
                          })
                        }
                        className="rounded-lg border border-rose-500/50 bg-rose-950/40 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60 disabled:opacity-50"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          dispatch({
                            type: "APPROVE_TICKET",
                            command: {
                              ticketId: ticket.id,
                              reviewerEmail,
                              comment: commentVal,
                            },
                          })
                        }
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                      >
                        {isBusy ? "Decrypting & Replaying..." : "Approve & Replay Upstream"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 border-t border-slate-800 pt-3 text-xs text-slate-400">
                    <p>
                      Decided by <strong className="text-slate-200">{ticket.decidedByEmail}</strong>
                      {ticket.decisionComment ? ` — "${ticket.decisionComment}"` : ""}
                    </p>
                    {ticket.replayStatusCode !== null && (
                      <div className="mt-2">
                        <p className="text-emerald-400">
                          Upstream Replay Status: HTTP {ticket.replayStatusCode}
                        </p>
                        {ticket.replayResponseBody && (
                          <pre className="mt-1.5 max-h-32 overflow-auto rounded-lg bg-slate-950 p-2.5 font-mono text-[11px] text-slate-300">
                            {ticket.replayResponseBody}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}
