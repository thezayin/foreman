"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { useAgentInventoryViewModel } from "@/features/agents/presentation/viewmodel/useAgentInventoryViewModel";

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
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
            Sprint 1 · Screen 1 · Agent Inventory &amp; Zero-Trust Vault
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            AI Agents &amp; Credential Vault
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Agents authenticate with scoped <code className="text-slate-200">fm_agt_live_</code>{" "}
            tokens while real upstream API keys remain AES-256-GCM encrypted in the vault.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            &larr; System Telemetry
          </Link>
          <button
            type="button"
            onClick={() => dispatch({ type: "LOAD_INVENTORY" })}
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

      {state.newlyMintedAgent && (
        <div className="mt-6 rounded-xl border border-amber-500/50 bg-amber-950/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                One-Time Agent Token — Copy Now (Never Shown Again)
              </p>
              <p className="mt-1 text-sm text-amber-100">
                Agent: <strong>{state.newlyMintedAgent.agent.name}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void onCopyToken(state.newlyMintedAgent?.plaintextToken ?? "")}
                className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                {copiedToken ? "Copied!" : "Copy Bearer Token"}
              </button>
              <button
                type="button"
                onClick={() => dispatch({ type: "DISMISS_MINTED_TOKEN" })}
                className="rounded-lg border border-amber-500/40 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-900/40"
              >
                Dismiss
              </button>
            </div>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300">
            {state.newlyMintedAgent.plaintextToken}
          </pre>
        </div>
      )}

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={onVaultSubmit}
          className="rounded-xl border border-slate-800 bg-slate-900/70 p-6"
        >
          <h2 className="text-lg font-semibold text-white">1. Store Upstream Credential</h2>
          <p className="mt-1 text-xs text-slate-400">
            Encrypted with AES-256-GCM before storage; injected automatically by the Go gateway.
          </p>

          <div className="mt-4 space-y-3">
            <input
              type="text"
              required
              placeholder="Credential name (e.g. openai-prod)"
              value={credName}
              onChange={(e) => setCredName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Provider (openai, stripe)"
                value={credProvider}
                onChange={(e) => setCredProvider(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="url"
                required
                placeholder="https://api.openai.com"
                value={credUrl}
                onChange={(e) => setCredUrl(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <input
              type="password"
              required
              minLength={8}
              placeholder="Upstream API Secret (sk-...)"
              value={credSecret}
              onChange={(e) => setCredSecret(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={state.isSubmitting}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            Encrypt &amp; Save to Vault
          </button>

          {state.credentials.length > 0 && (
            <div className="mt-5 border-t border-slate-800 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Vaulted Credentials ({state.credentials.length})
              </p>
              <ul className="mt-2 space-y-2 text-xs">
                {state.credentials.map((cred) => (
                  <li
                    key={cred.id}
                    className="flex items-center justify-between rounded-lg bg-slate-950/80 px-3 py-2"
                  >
                    <span className="font-medium text-slate-200">{cred.name}</span>
                    <span className="font-mono text-slate-400">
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
          className="rounded-xl border border-slate-800 bg-slate-900/70 p-6"
        >
          <h2 className="text-lg font-semibold text-white">2. Register AI Agent</h2>
          <p className="mt-1 text-xs text-slate-400">
            Mints a scoped bearer badge bound to a vaulted upstream credential.
          </p>

          <div className="mt-4 space-y-3">
            <input
              type="text"
              required
              placeholder="Agent name (e.g. treasury-wire-bot)"
              value={agentName}
              onChange={(e) => setAgentName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Team (finance, platform)"
                value={agentTeam}
                onChange={(e) => setAgentTeam(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Daily budget USD"
                value={agentBudget}
                onChange={(e) => setAgentBudget(e.target.value)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <select
              value={agentCredId}
              onChange={(e) => setAgentCredId(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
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
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            Mint Agent Token
          </button>
        </form>
      </section>

      <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            Registered Agents ({state.agents.length})
          </h2>
          <span className="text-xs text-slate-400">
            Gateway Proxy Endpoint: <code className="text-slate-200">http://localhost:8080/v1/*</code>
          </span>
        </div>

        {state.agents.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            No agents registered yet. Store a credential and mint your first agent token above.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Agent</th>
                  <th className="py-3 pr-4">Team</th>
                  <th className="py-3 pr-4">Token Prefix</th>
                  <th className="py-3 pr-4">Daily Cap</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {state.agents.map((agent) => {
                  const isKillSwitched = agent.status === "kill_switched";
                  const isPaused = agent.status === "paused";
                  return (
                    <tr key={agent.id}>
                      <td className="py-3.5 pr-4 font-medium text-white">{agent.name}</td>
                      <td className="py-3.5 pr-4 text-slate-300">{agent.teamName}</td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-400">
                        {agent.tokenPrefix}...
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-slate-300">
                        {agent.dailyBudgetUsd !== null ? `$${agent.dailyBudgetUsd.toFixed(2)}` : "—"}
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                            agent.status === "active"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : isPaused
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-rose-500/20 text-rose-400"
                          }`}
                        >
                          {agent.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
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
                              className="rounded border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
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
                            className="rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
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
    </main>
  );
}
