"use client";

import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { PolicyEnforcementMode } from "@/features/policies/domain/entities/PolicyEntity";
import { usePolicyStudioViewModel } from "@/features/policies/presentation/viewmodel/usePolicyStudioViewModel";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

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
    <main className={`${jakarta.className} min-h-screen bg-white text-black`}>
      <div className="mx-auto max-w-[1140px] px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <span className="inline-block rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-extrabold text-black">
              Screen 2 · Plain-English Policy Studio &amp; OPA Simulator
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] text-black">
              Deterministic Policy Studio
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Compile natural-language guardrails into verified Rego v1, simulate verdicts, and
              publish live bundles to the Go Gateway.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              &larr; Telemetry
            </Link>
            <Link
              href="/agents"
              className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Agents &amp; Vault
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

        <section className="mt-8 grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={onCompileSubmit}
            className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6"
          >
            <h2 className="text-lg font-extrabold text-black">1. Author &amp; Compile Policy</h2>
            <p className="mt-1 text-xs text-neutral-600">
              Validated via{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-bold text-black">
                opa check
              </code>{" "}
              before saving.
            </p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Policy name (e.g. Treasury Guardrail)"
                  value={policyName}
                  onChange={(e) => setPolicyName(e.target.value)}
                  className="col-span-2 rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
                <select
                  value={enforcementMode}
                  onChange={(e) =>
                    setEnforcementMode(e.target.value as PolicyEnforcementMode)
                  }
                  className="rounded-xl border border-black/15 bg-white px-3 py-2.5 text-sm font-semibold text-black focus:border-[#1860F0] focus:outline-none"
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
                className="w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={state.isSubmitting}
              className="mt-4 rounded-full bg-[#1860F0] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
            >
              {state.isSubmitting ? "Compiling Rego..." : "Compile & Verify Rego"}
            </button>

            <div className="mt-6 border-t border-black/10 pt-4">
              <p className="text-xs font-extrabold uppercase tracking-wider text-neutral-500">
                Tenant Policies ({state.policies.length})
              </p>
              {state.policies.length === 0 ? (
                <p className="mt-2 text-xs text-neutral-500">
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
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                          isSelected
                            ? "border-[#1860F0] bg-[#F3F1FF]"
                            : "border-black/10 bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            dispatch({ type: "SELECT_POLICY", policyId: pol.id })
                          }
                          className="text-left"
                        >
                          <p className="font-bold text-black">{pol.name}</p>
                          <p className="mt-0.5 text-neutral-600">
                            {pol.latestVersion?.englishPrompt}
                          </p>
                        </button>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${
                              isPublished
                                ? "bg-emerald-100 text-emerald-900"
                                : "bg-[#FFE97A] text-black"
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
                              className="rounded-full bg-black px-3 py-1 text-[11px] font-bold text-white hover:bg-neutral-800"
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
            <div className="rounded-[24px] border border-black/10 bg-[#F3F1FF]/60 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-black">
                  2. Compiled Rego v1 Inspection
                </h2>
                {selectedPolicy?.latestVersion && (
                  <span className="rounded-full bg-white px-3 py-0.5 font-mono text-xs font-bold text-black">
                    v{selectedPolicy.latestVersion.versionNum}
                  </span>
                )}
              </div>
              <pre className="mt-3 max-h-60 overflow-auto rounded-xl bg-black p-4 font-mono text-xs text-[#FFE97A]">
                {selectedPolicy?.latestVersion?.compiledRego ??
                  "# Compile or select a policy on the left to inspect its Rego v1 module."}
              </pre>
            </div>

            <div className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6">
              <h2 className="text-lg font-extrabold text-black">3. Dry-Run OPA Simulator</h2>
              <p className="mt-1 text-xs text-neutral-600">
                Test sample agent payloads against{" "}
                <strong className="text-black">
                  {selectedPolicy ? selectedPolicy.name : "current draft prompt"}
                </strong>
                .
              </p>

              <textarea
                rows={6}
                value={simJson}
                onChange={(e) => setSimJson(e.target.value)}
                className="mt-3 w-full rounded-xl border border-black/15 bg-white p-3.5 font-mono text-xs text-black focus:border-[#1860F0] focus:outline-none"
              />

              <div className="mt-3 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={state.isSimulating}
                  onClick={onRunSimulation}
                  className="rounded-full bg-black px-5 py-2 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-50"
                >
                  {state.isSimulating ? "Evaluating OPA..." : "Simulate Verdict"}
                </button>

                {state.simulationResult && (
                  <span
                    className={`rounded-full px-3.5 py-1 text-xs font-extrabold uppercase ${
                      state.simulationResult.decision === "ALLOW"
                        ? "bg-emerald-100 text-emerald-900"
                        : state.simulationResult.decision === "HOLD"
                          ? "bg-[#FFE97A] text-black"
                          : "bg-rose-100 text-rose-900"
                    }`}
                  >
                    Verdict: {state.simulationResult.decision}
                  </span>
                )}
              </div>

              {state.simulationResult && state.simulationResult.reasons.length > 0 && (
                <ul className="mt-3 space-y-1 rounded-xl border border-black/10 bg-white p-3 text-xs text-neutral-700">
                  {state.simulationResult.reasons.map((r) => (
                    <li key={r}>&bull; {r}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
