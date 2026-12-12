"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { useAgentInventoryViewModel } from "@/features/agents/presentation/viewmodel/useAgentInventoryViewModel";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export function AgentInventoryView() {
  const { state, dispatch, pendingAction, consumeAction } = useAgentInventoryViewModel();

  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );
  const [copiedToken, setCopiedToken] = useState(false);

  const [credName, setCredName] = useState("");
  const [credProvider, setCredProvider] = useState("openai");
  const [credUrl, setCredUrl] = useState("https://api.openai.com");
  const [credSecret, setCredSecret] = useState("");

  const [agentName, setAgentName] = useState("");
  const [agentTeam, setAgentTeam] = useState("platform");
  const [agentCredId, setAgentCredId] = useState("");
  const [agentBudget, setAgentBudget] = useState("100");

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

  function onVaultSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    dispatch({
      type: "STORE_VAULT_CREDENTIAL",
      command: {
        name: credName,
        provider: credProvider,
        plaintextSecret: credSecret,
        upstreamBaseUrl: credUrl,
        authHeaderName: "Authorization",
        authScheme: "Bearer",
      },
    });
    setCredName("");
    setCredSecret("");
  }

  function onAgentSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsedBudget = Number.parseFloat(agentBudget);
    dispatch({
      type: "REGISTER_AGENT",
      command: {
        name: agentName,
        teamName: agentTeam,
        description: null,
        defaultCredentialId: agentCredId.length > 0 ? agentCredId : null,
        dailyBudgetUsd: Number.isFinite(parsedBudget) ? parsedBudget : null,
      },
    });
    setAgentName("");
  }

  async function onCopyToken(token: string) {
    try {
      await navigator.clipboard.writeText(token);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
    } catch {
      setCopiedToken(false);
    }
  }

  return (
    <main className={`${jakarta.className} min-h-screen bg-white text-black`}>
      <div className="mx-auto max-w-[1140px] px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <span className="inline-block rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-extrabold text-black">
              Screen 1 · Agent Inventory &amp; Zero-Trust Vault
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] text-black">
              AI Agents &amp; Credential Vault
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Agents authenticate with scoped{" "}
              <code className="rounded bg-[#FAFAFC] px-1.5 py-0.5 font-bold text-black">
                fm_agt_live_
              </code>{" "}
              tokens while real upstream API keys remain AES-256-GCM encrypted in the vault.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              &larr; System Telemetry
            </Link>
            <button
              type="button"
              onClick={() => dispatch({ type: "LOAD_INVENTORY" })}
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

        {state.newlyMintedAgent && (
          <div className="mt-6 rounded-[24px] border-2 border-black bg-[#FFE97A] p-5 text-black">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-black">
                  One-Time Agent Token — Copy Now (Never Shown Again)
                </p>
                <p className="mt-1 text-sm font-medium text-black/85">
                  Agent: <strong>{state.newlyMintedAgent.agent.name}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void onCopyToken(state.newlyMintedAgent?.plaintextToken ?? "")}
                  className="rounded-full bg-black px-3.5 py-1.5 text-xs font-bold text-white hover:bg-neutral-800"
                >
                  {copiedToken ? "Copied!" : "Copy Bearer Token"}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "DISMISS_MINTED_TOKEN" })}
                  className="rounded-full border border-black/25 bg-white px-3.5 py-1.5 text-xs font-bold text-black hover:bg-neutral-100"
                >
                  Dismiss
                </button>
              </div>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-xl bg-black p-3 font-mono text-xs text-[#FFE97A]">
              {state.newlyMintedAgent.plaintextToken}
            </pre>
          </div>
        )}

        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={onVaultSubmit}
            className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6"
          >
            <h2 className="text-lg font-extrabold text-black">1. Store Upstream Credential</h2>
            <p className="mt-1 text-xs text-neutral-600">
              Encrypted with AES-256-GCM before storage; injected automatically by the Go gateway.
            </p>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Credential name (e.g. openai-prod)"
                value={credName}
                onChange={(e) => setCredName(e.target.value)}
                className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Provider (openai, stripe)"
                  value={credProvider}
                  onChange={(e) => setCredProvider(e.target.value)}
                  className="rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
                <input
                  type="url"
                  required
                  placeholder="https://api.openai.com"
                  value={credUrl}
                  onChange={(e) => setCredUrl(e.target.value)}
                  className="rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
              </div>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Upstream API Secret (sk-...)"
                value={credSecret}
                onChange={(e) => setCredSecret(e.target.value)}
                className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={state.isSubmitting}
              className="mt-4 rounded-full bg-black px-5 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              Encrypt &amp; Save to Vault
            </button>

            {state.credentials.length > 0 && (
              <div className="mt-5 border-t border-black/10 pt-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-neutral-500">
                  Vaulted Credentials ({state.credentials.length})
                </p>
                <ul className="mt-2 space-y-2 text-xs">
                  {state.credentials.map((cred) => (
                    <li
                      key={cred.id}
                      className="flex items-center justify-between rounded-xl border border-black/10 bg-white px-3.5 py-2.5"
                    >
                      <span className="font-bold text-black">{cred.name}</span>
                      <span className="font-mono text-neutral-500">
                        {cred.provider} &rarr; {cred.upstreamBaseUrl}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>

          <form
            onSubmit={onAgentSubmit}
            className="rounded-[24px] border border-black/10 bg-[#F3F1FF]/70 p-6"
          >
            <h2 className="text-lg font-extrabold text-black">2. Register AI Agent</h2>
            <p className="mt-1 text-xs text-neutral-600">
              Mints a scoped bearer badge bound to a vaulted upstream credential.
            </p>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Agent name (e.g. treasury-wire-bot)"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Team (finance, platform)"
                  value={agentTeam}
                  onChange={(e) => setAgentTeam(e.target.value)}
                  className="rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Daily budget USD"
                  value={agentBudget}
                  onChange={(e) => setAgentBudget(e.target.value)}
                  className="rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
              </div>
              <select
                value={agentCredId}
                onChange={(e) => setAgentCredId(e.target.value)}
                className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black focus:border-[#1860F0] focus:outline-none"
              >
                <option value="">-- Bind Vaulted Credential (Optional) --</option>
                {state.credentials.map((cred) => (
                  <option key={cred.id} value={cred.id}>
                    {cred.name} ({cred.provider})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={state.isSubmitting}
              className="mt-4 rounded-full bg-[#1860F0] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
            >
              Mint Agent Token
            </button>
          </form>
        </section>

        <section className="mt-8 rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-black">
              Registered Agents ({state.agents.length})
            </h2>
            <span className="text-xs text-neutral-600">
              Gateway Proxy Endpoint:{" "}
              <code className="rounded bg-white px-2 py-0.5 font-bold text-black">
                http://localhost:8080/v1/*
              </code>
            </span>
          </div>

          {state.agents.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-600">
              No agents registered yet. Store a credential and mint your first agent token above.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-black/10 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/10 bg-[#FAFAFC] text-xs font-extrabold uppercase text-neutral-500">
                  <tr>
                    <th className="py-3 px-4">Agent</th>
                    <th className="py-3 px-4">Team</th>
                    <th className="py-3 px-4">Token Prefix</th>
                    <th className="py-3 px-4">Daily Cap</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {state.agents.map((agent) => {
                    const isKillSwitched = agent.status === "kill_switched";
                    const isPaused = agent.status === "paused";
                    return (
                      <tr key={agent.id}>
                        <td className="py-3.5 px-4 font-bold text-black">{agent.name}</td>
                        <td className="py-3.5 px-4 text-neutral-700">{agent.teamName}</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-neutral-500">
                          {agent.tokenPrefix}...
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-black">
                          {agent.dailyBudgetUsd !== null ? `$${agent.dailyBudgetUsd.toFixed(2)}` : "—"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block rounded-full px-3 py-0.5 text-xs font-extrabold uppercase ${
                              agent.status === "active"
                                ? "bg-emerald-100 text-emerald-900"
                                : isPaused
                                  ? "bg-[#FFE97A] text-black"
                                  : "bg-rose-100 text-rose-900"
                            }`}
                          >
                            {agent.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            {!isKillSwitched && (
                              <button
                                type="button"
                                onClick={() =>
                                  dispatch({
                                    type: "UPDATE_AGENT_STATUS",
                                    agentId: agent.id,
                                    status: isPaused ? "active" : "paused",
                                  })
                                }
                                className="rounded-full border border-black/15 bg-white px-3 py-1 text-xs font-bold text-black hover:bg-[#FAFAFC]"
                              >
                                {isPaused ? "Resume" : "Pause"}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isKillSwitched}
                              onClick={() =>
                                dispatch({
                                  type: "TRIGGER_KILL_SWITCH",
                                  agentId: agent.id,
                                })
                              }
                              className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {isKillSwitched ? "Killed" : "Kill Switch"}
                            </button>
                          </div>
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
