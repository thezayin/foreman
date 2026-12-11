"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { PolicyEnforcementMode } from "@/features/policies/domain/entities/PolicyEntity";
import { usePolicyStudioViewModel } from "@/features/policies/presentation/viewmodel/usePolicyStudioViewModel";

const DEFAULT_SIMULATION_INPUT = JSON.stringify(
  {
    target_system: "stripe",
    tool_name: "create_payout",
    payload: {
      amount: 6200,
      currency: "GBP",
    },
  },
  null,
  2,
);

export function PolicyStudioView() {
  const { state, selectedPolicy, dispatch, pendingAction, consumeAction } =
    usePolicyStudioViewModel();

  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );

  const [policyName, setPolicyName] = useState("");
  const [enforcementMode, setEnforcementMode] = useState<PolicyEnforcementMode>("enforce");
  const [englishPrompt, setEnglishPrompt] = useState(
    "Hold stripe payouts over 5000 and block delete operations",
  );
  const [simJson, setSimJson] = useState(DEFAULT_SIMULATION_INPUT);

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

  function onCompileSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    dispatch({
      type: "CREATE_AND_COMPILE_POLICY",
      command: {
        name: policyName,
        description: null,
        enforcementMode,
        englishPrompt,
      },
    });
    setPolicyName("");
  }

  function onRunSimulation() {
    try {
      const parsed: unknown = JSON.parse(simJson);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        setToast({ message: "Sample input must be a valid JSON object.", level: "error" });
        return;
      }
      const activeRego = selectedPolicy?.latestVersion?.compiledRego ?? null;
      dispatch({
        type: "SIMULATE_POLICY",
        command: {
          englishPrompt: activeRego ? null : englishPrompt,
          compiledRego: activeRego,
          sampleInput: parsed as Record<string, unknown>,
        },
      });
    } catch {
      setToast({ message: "Invalid JSON syntax in simulator payload.", level: "error" });
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
            Sprint 2 · Screen 2 · Plain-English Policy Studio &amp; OPA Simulator
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Deterministic Policy Studio
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Compile natural-language guardrails into verified Rego v1, simulate verdicts, and
            publish live bundles to the Go Gateway.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            &larr; Telemetry
          </Link>
          <Link
            href="/agents"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Agents &amp; Vault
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

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={onCompileSubmit}
          className="rounded-xl border border-slate-800 bg-slate-900/70 p-6"
        >
          <h2 className="text-lg font-semibold text-white">1. Author &amp; Compile Policy</h2>
          <p className="mt-1 text-xs text-slate-400">
            Validated via <code className="text-slate-200">opa check</code> before saving.
          </p>

          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="Policy name (e.g. Treasury Guardrail)"
                value={policyName}
                onChange={(e) => setPolicyName(e.target.value)}
                className="col-span-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
              <select
                value={enforcementMode}
                onChange={(e) =>
                  setEnforcementMode(e.target.value as PolicyEnforcementMode)
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              >
                <option value="enforce">Enforce</option>
                <option value="audit_only">Audit Only</option>
              </select>
            </div>

            <textarea
              rows={3}
              required
              placeholder="e.g. Hold stripe payouts over 5000 and block delete operations"
              value={englishPrompt}
              onChange={(e) => setEnglishPrompt(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={state.isSubmitting}
            className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-purple-500 disabled:opacity-50"
          >
            {state.isSubmitting ? "Compiling Rego..." : "Compile & Verify Rego"}
          </button>

          <div className="mt-6 border-t border-slate-800 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tenant Policies ({state.policies.length})
            </p>
            {state.policies.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No policies compiled yet. Create your first policy above.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {state.policies.map((pol) => {
                  const isSelected = pol.id === selectedPolicy?.id;
                  const isPublished =
                    pol.activeVersionId !== null &&
                    pol.activeVersionId === pol.latestVersion?.id;
                  return (
                    <li
                      key={pol.id}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs ${
                        isSelected
                          ? "border-purple-500/60 bg-purple-950/30"
                          : "border-slate-800 bg-slate-950/70"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          dispatch({ type: "SELECT_POLICY", policyId: pol.id })
                        }
                        className="text-left"
                      >
                        <p className="font-semibold text-white">{pol.name}</p>
                        <p className="mt-0.5 text-slate-400">
                          {pol.latestVersion?.englishPrompt}
                        </p>
                      </button>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                            isPublished
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {isPublished ? "Active" : "Draft"}
                        </span>
                        {pol.latestVersion && !isPublished && (
                          <button
                            type="button"
                            disabled={state.isSubmitting}
                            onClick={() =>
                              dispatch({
                                type: "PUBLISH_POLICY_VERSION",
                                policyId: pol.id,
                                versionId: pol.latestVersion?.id ?? "",
                              })
                            }
                            className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                          >
                            Publish
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </form>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                2. Compiled Rego v1 Inspection
              </h2>
              {selectedPolicy?.latestVersion && (
                <span className="font-mono text-xs text-slate-400">
                  v{selectedPolicy.latestVersion.versionNum}
                </span>
              )}
            </div>
            <pre className="mt-3 max-h-60 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-emerald-300">
              {selectedPolicy?.latestVersion?.compiledRego ??
                "# Compile or select a policy on the left to inspect its Rego v1 module."}
            </pre>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="text-lg font-semibold text-white">3. Dry-Run OPA Simulator</h2>
            <p className="mt-1 text-xs text-slate-400">
              Test sample agent payloads against{" "}
              <strong className="text-slate-200">
                {selectedPolicy ? selectedPolicy.name : "current draft prompt"}
              </strong>
              .
            </p>

            <textarea
              rows={6}
              value={simJson}
              onChange={(e) => setSimJson(e.target.value)}
              className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200 focus:border-purple-500 focus:outline-none"
            />

            <div className="mt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={state.isSimulating}
                onClick={onRunSimulation}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                {state.isSimulating ? "Evaluating OPA..." : "Simulate Verdict"}
              </button>

              {state.simulationResult && (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${
                    state.simulationResult.decision === "ALLOW"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : state.simulationResult.decision === "HOLD"
                        ? "bg-amber-500/20 text-amber-300"
                        : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  Verdict: {state.simulationResult.decision}
                </span>
              )}
            </div>

            {state.simulationResult && state.simulationResult.reasons.length > 0 && (
              <ul className="mt-3 space-y-1 rounded-lg border border-slate-800 bg-slate-950/80 p-3 text-xs text-slate-300">
                {state.simulationResult.reasons.map((r) => (
                  <li key={r}>&bull; {r}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
