"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { NotificationChannelType } from "@/features/notifications/domain/entities/NotificationChannelEntity";
import { useNotificationsViewModel } from "@/features/notifications/presentation/viewmodel/useNotificationsViewModel";

export function NotificationsView() {
  const { state, dispatch, pendingAction, consumeAction } = useNotificationsViewModel();

  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );
  const [name, setName] = useState("");
  const [channelType, setChannelType] = useState<NotificationChannelType>("slack_webhook");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [signingSecret, setSigningSecret] = useState("");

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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !webhookUrl.trim()) {
      setToast({ message: "Channel name and webhook URL are required.", level: "error" });
      return;
    }
    dispatch({
      type: "CREATE_CHANNEL",
      command: {
        name: name.trim(),
        channelType,
        webhookUrl: webhookUrl.trim(),
        signingSecret: signingSecret.trim() || undefined,
        enabled: true,
      },
    });
    setName("");
    setWebhookUrl("");
    setSigningSecret("");
  }

  const enabledCount = state.channels.filter((c) => c.enabled).length;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
            Phase 2 · Real-Time Approval Webhooks &amp; Slack Alerts
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Approval Notification Channels
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure Slack Block Kit or HMAC-SHA256 signed endpoints alerted asynchronously the
            instant an OPA policy triggers a <code className="text-slate-200">HOLD</code> ticket.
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
          <Link
            href="/audit"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Audit Reports
          </Link>
          <button
            type="button"
            onClick={() => dispatch({ type: "LOAD_CHANNELS" })}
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

      {state.newlyCreatedSecret && (
        <div className="mt-6 rounded-xl border border-amber-500/50 bg-amber-950/40 p-4 text-sm text-amber-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold text-amber-300">
              One-Time HMAC Signing Secret for &ldquo;{state.newlyCreatedSecret.channelName}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => dispatch({ type: "DISMISS_SECRET_BANNER" })}
              className="rounded border border-amber-500/40 px-2.5 py-1 text-xs text-amber-200 hover:bg-amber-900/50"
            >
              Dismiss
            </button>
          </div>
          <p className="mt-1 text-xs text-amber-200/80">
            Copy this secret now to verify <code className="text-white">X-Foreman-Signature</code>{" "}
            headers on your receiver. It will be masked after leaving this screen.
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 px-3 py-2 font-mono text-xs text-emerald-300">
            {state.newlyCreatedSecret.secret}
          </pre>
        </div>
      )}

      <section className="mt-8 grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={onSubmit}
          className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-3"
        >
          <h2 className="text-lg font-semibold text-white">Register Notification Channel</h2>
          <p className="mt-1 text-xs text-slate-400">
            Channels sync immediately into Redis so the Go gateway alerts reviewers without
            restarts.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">Channel Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Treasury Ops Slack"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Delivery Format</label>
              <select
                value={channelType}
                onChange={(e) => setChannelType(e.target.value as NotificationChannelType)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="slack_webhook">Slack Incoming Webhook (Block Kit)</option>
                <option value="hmac_webhook">HMAC-SHA256 Signed JSON Webhook</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            <label className="block text-xs font-medium text-slate-300">Webhook Endpoint URL</label>
            <input
              type="url"
              required
              placeholder={
                channelType === "slack_webhook"
                  ? "https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXX"
                  : "https://ops.example.com/webhooks/foreman-approvals"
              }
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="mt-4">
            <label className="block text-xs font-medium text-slate-300">
              HMAC Signing Secret{" "}
              <span className="text-slate-500">
                (optional — auto-generated whsec_... for HMAC webhooks if blank)
              </span>
            </label>
            <input
              type="text"
              placeholder="Leave blank to auto-generate whsec_..."
              value={signingSecret}
              onChange={(e) => setSigningSecret(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="mt-5 flex items-center justify-end">
            <button
              type="submit"
              disabled={state.isCreating}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {state.isCreating ? "Saving Channel..." : "Add Notification Channel"}
            </button>
          </div>
        </form>

        <aside className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Webhook Signature Spec
            </h2>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs text-emerald-300">
              {enabledCount} active
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Every outbound HTTP POST includes replay-resistant headers so receivers can verify
            authenticity before surfacing approval buttons:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-300">
{`X-Foreman-Event: approval.hold.created
X-Foreman-Delivery: <ticket_uuid>
X-Foreman-Timestamp: 1797059160
X-Foreman-Signature: t=1797059160,v1=<hex>

signed = "{timestamp}.{raw_json_body}"
v1 = hmac_sha256(signing_secret, signed)`}
          </pre>
        </aside>
      </section>

      <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <h2 className="text-lg font-semibold text-white">Configured Channels</h2>
        <p className="mt-1 text-xs text-slate-400">
          Use <strong>Send Test Alert</strong> to dispatch a sample{" "}
          <code className="text-slate-300">approval.hold.created</code> event immediately.
        </p>

        {state.channels.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            No notification channels configured yet. Add a Slack or HMAC webhook above to receive
            real-time alerts when agents hit <code className="text-slate-300">HOLD</code> rules.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {state.channels.map((channel) => {
              const isBusy = state.busyChannelId === channel.id;
              return (
                <article
                  key={channel.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                >
                  <div className="min-w-[260px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          channel.enabled
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        {channel.enabled ? "ACTIVE" : "PAUSED"}
                      </span>
                      <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-mono text-xs text-indigo-300">
                        {channel.channelType}
                      </span>
                      <h3 className="text-sm font-semibold text-white">{channel.name}</h3>
                    </div>

                    <p className="mt-1.5 break-all font-mono text-xs text-slate-400">
                      {channel.webhookUrl}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">
                      Secret:{" "}
                      {channel.hasSigningSecret
                        ? (channel.signingSecretPreview ?? "Configured")
                        : "None"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        dispatch({ type: "TEST_CHANNEL", channelId: channel.id })
                      }
                      className="rounded-lg border border-cyan-500/40 bg-cyan-950/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/60 disabled:opacity-50"
                    >
                      {isBusy ? "Working..." : "Send Test Alert"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        dispatch({
                          type: "UPDATE_CHANNEL",
                          command: {
                            channelId: channel.id,
                            enabled: !channel.enabled,
                          },
                        })
                      }
                      className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 disabled:opacity-50"
                    >
                      {channel.enabled ? "Pause" : "Enable"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        dispatch({ type: "DELETE_CHANNEL", channelId: channel.id })
                      }
                      className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
