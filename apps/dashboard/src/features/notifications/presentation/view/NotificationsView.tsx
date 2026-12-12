"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { NotificationChannelType } from "@/features/notifications/domain/entities/NotificationChannelEntity";
import { useNotificationsViewModel } from "@/features/notifications/presentation/viewmodel/useNotificationsViewModel";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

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
    <main className={`${jakarta.className} min-h-screen bg-white text-black`}>
      <div className="mx-auto max-w-[1140px] px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <span className="inline-block rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-extrabold text-black">
              Screen 6 · Real-Time Approval Webhooks &amp; Slack Alerts
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] text-black">
              Approval Notification Channels
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Configure Slack Block Kit or HMAC-SHA256 signed endpoints alerted asynchronously the
              instant an OPA policy triggers a{" "}
              <code className="rounded bg-[#FAFAFC] px-1.5 py-0.5 font-bold text-black">
                HOLD
              </code>{" "}
              ticket.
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
            <Link
              href="/audit"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Audit Reports
            </Link>
            <button
              type="button"
              onClick={() => dispatch({ type: "LOAD_CHANNELS" })}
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

        {state.newlyCreatedSecret && (
          <div className="mt-6 rounded-[24px] border-2 border-black bg-[#FFE97A] p-5 text-sm text-black">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-extrabold text-black">
                One-Time HMAC Signing Secret for &ldquo;{state.newlyCreatedSecret.channelName}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => dispatch({ type: "DISMISS_SECRET_BANNER" })}
                className="rounded-full border border-black/25 bg-white px-3 py-1 text-xs font-bold text-black hover:bg-neutral-100"
              >
                Dismiss
              </button>
            </div>
            <p className="mt-1 text-xs text-black/80">
              Copy this secret now to verify{" "}
              <code className="font-bold text-black">X-Foreman-Signature</code> headers on your
              receiver. It will be masked after leaving this screen.
            </p>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-black px-3.5 py-2.5 font-mono text-xs text-[#FFE97A]">
              {state.newlyCreatedSecret.secret}
            </pre>
          </div>
        )}

        <section className="mt-8 grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={onSubmit}
            className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6 lg:col-span-3"
          >
            <h2 className="text-lg font-extrabold text-black">Register Notification Channel</h2>
            <p className="mt-1 text-xs text-neutral-600">
              Channels sync immediately into Redis so the Go gateway alerts reviewers without
              restarts.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-black">Channel Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Treasury Ops Slack"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-black">Delivery Format</label>
                <select
                  value={channelType}
                  onChange={(e) => setChannelType(e.target.value as NotificationChannelType)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-black focus:border-[#1860F0] focus:outline-none"
                >
                  <option value="slack_webhook">Slack Incoming Webhook (Block Kit)</option>
                  <option value="hmac_webhook">HMAC-SHA256 Signed JSON Webhook</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-bold text-black">Webhook Endpoint URL</label>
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
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 font-mono text-xs text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
            </div>

            <div className="mt-4">
              <label className="block text-xs font-bold text-black">
                HMAC Signing Secret{" "}
                <span className="font-normal text-neutral-500">
                  (optional — auto-generated whsec_... for HMAC webhooks if blank)
                </span>
              </label>
              <input
                type="text"
                placeholder="Leave blank to auto-generate whsec_..."
                value={signingSecret}
                onChange={(e) => setSigningSecret(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 font-mono text-xs text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
            </div>

            <div className="mt-5 flex items-center justify-end">
              <button
                type="submit"
                disabled={state.isCreating}
                className="rounded-full bg-[#1860F0] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
              >
                {state.isCreating ? "Saving Channel..." : "Add Notification Channel"}
              </button>
            </div>
          </form>

          <aside className="rounded-[24px] border border-black/10 bg-[#F3F1FF]/70 p-6 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">
                Webhook Signature Spec
              </h2>
              <span className="rounded-full bg-white px-3 py-0.5 font-mono text-xs font-bold text-[#1860F0]">
                {enabledCount} active
              </span>
            </div>
            <p className="mt-2 text-xs text-neutral-600">
              Every outbound HTTP POST includes replay-resistant headers so receivers can verify
              authenticity before surfacing approval buttons:
            </p>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-black p-3.5 font-mono text-[11px] leading-relaxed text-[#FFE97A]">
{`X-Foreman-Event: approval.hold.created
X-Foreman-Delivery: <ticket_uuid>
X-Foreman-Timestamp: 1797059160
X-Foreman-Signature: t=1797059160,v1=<hex>

signed = "{timestamp}.{raw_json_body}"
v1 = hmac_sha256(signing_secret, signed)`}
            </pre>
          </aside>
        </section>

        <section className="mt-8 rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6">
          <h2 className="text-lg font-extrabold text-black">Configured Channels</h2>
          <p className="mt-1 text-xs text-neutral-600">
            Use <strong>Send Test Alert</strong> to dispatch a sample{" "}
            <code className="font-bold text-black">approval.hold.created</code> event immediately.
          </p>

          {state.channels.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-600">
              No notification channels configured yet. Add a Slack or HMAC webhook above to receive
              real-time alerts when agents hit{" "}
              <code className="font-bold text-black">HOLD</code> rules.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {state.channels.map((channel) => {
                const isBusy = state.busyChannelId === channel.id;
                return (
                  <article
                    key={channel.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-black/10 bg-white p-4"
                  >
                    <div className="min-w-[260px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                            channel.enabled
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-neutral-100 text-neutral-600"
                          }`}
                        >
                          {channel.enabled ? "ACTIVE" : "PAUSED"}
                        </span>
                        <span className="rounded-full bg-[#F3F1FF] px-2.5 py-0.5 font-mono text-xs font-bold text-black">
                          {channel.channelType}
                        </span>
                        <h3 className="text-sm font-extrabold text-black">{channel.name}</h3>
                      </div>

                      <p className="mt-1.5 break-all font-mono text-xs text-neutral-600">
                        {channel.webhookUrl}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-neutral-500">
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
                        className="rounded-full border border-black/15 bg-[#F3F1FF] px-3.5 py-1.5 text-xs font-bold text-black transition hover:bg-[#B7A8FF]/40 disabled:opacity-50"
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
                        className="rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-bold text-black transition hover:bg-[#FAFAFC] disabled:opacity-50"
                      >
                        {channel.enabled ? "Pause" : "Enable"}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          dispatch({ type: "DELETE_CHANNEL", channelId: channel.id })
                        }
                        className="rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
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
      </div>
    </main>
  );
}
