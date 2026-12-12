"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { ForemanRole, getForemanSession } from "@/core/auth/sessionStore";
import { SessionRoleBar } from "@/features/team/presentation/view/SessionRoleBar";
import { useTeamViewModel } from "@/features/team/presentation/viewmodel/useTeamViewModel";

const ROLES: readonly ForemanRole[] = ["admin", "approver", "auditor", "viewer"];

export function TeamView() {
  const { state, dispatch, pendingAction, consumeAction } = useTeamViewModel();

  const [toast, setToast] = useState<{ message: string; level: "info" | "error" } | null>(
    null,
  );
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<ForemanRole>("approver");
  const [jwtEmail, setJwtEmail] = useState("operator@acme.co.uk");
  const [jwtRole, setJwtRole] = useState<ForemanRole>("admin");

  useEffect(() => {
    const s = getForemanSession();
    setJwtEmail(s.email);
    setJwtRole(s.role);
  }, []);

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

  function onInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteEmail.trim() || !inviteName.trim()) {
      setToast({ message: "Email and full name are required.", level: "error" });
      return;
    }
    dispatch({
      type: "CREATE_USER",
      command: {
        email: inviteEmail.trim(),
        fullName: inviteName.trim(),
        role: inviteRole,
      },
    });
    setInviteEmail("");
    setInviteName("");
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="inline-block rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
            Phase 3 · OIDC/JWT Authentication, RBAC &amp; Envelope KMS
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            Team RBAC &amp; Security Posture
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage tenant operator roles (<code className="text-slate-200">admin</code>,{" "}
            <code className="text-slate-200">approver</code>,{" "}
            <code className="text-slate-200">auditor</code>,{" "}
            <code className="text-slate-200">viewer</code>), mint signed JWT sessions, and inspect
            active KMS envelope wrapping.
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
            href="/notifications"
            className="rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Notifications
          </Link>
          <button
            type="button"
            onClick={() => dispatch({ type: "LOAD_TEAM_CONTEXT" })}
            disabled={state.isLoading}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
          >
            {state.isLoading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </header>

      <SessionRoleBar onSessionChange={() => dispatch({ type: "LOAD_TEAM_CONTEXT" })} />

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

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Verified Control Plane Principal
          </p>
          {state.principal ? (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Identity</span>
                <span className="font-mono text-white">{state.principal.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enforced Role</span>
                <span className="rounded bg-indigo-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-300">
                  {state.principal.role}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Auth Method</span>
                <span className="font-mono text-emerald-300">{state.principal.authMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tenant ID</span>
                <span className="font-mono text-xs text-slate-300">
                  {state.principal.tenantId}
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Loading verified principal...</p>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6">
          <p className="text-xs uppercase tracking-wider text-slate-400">
            Envelope Key-Wrapping Provider
          </p>
          {state.kms ? (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Active KMS Backend</span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-300">
                  {state.kms.kmsProvider}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Data Encryption</span>
                <span className="font-mono text-white">{state.kms.envelopeAlgorithm}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tenant AAD Isolation</span>
                <span className="font-mono text-emerald-300">{state.kms.tenantAadBinding}</span>
              </div>
              <p className="pt-1 text-xs text-slate-500">
                Supports <code>local</code>, <code>aws_kms</code> (SigV4), and{" "}
                <code>vault_transit</code> via <code>KMS_PROVIDER</code>.
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">Loading KMS status...</p>
          )}
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={onInviteSubmit}
          className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-3"
        >
          <h2 className="text-lg font-semibold text-white">Add Tenant Operator</h2>
          <p className="mt-1 text-xs text-slate-400">
            Requires <code className="text-slate-200">admin</code> role. Non-admins receive{" "}
            <code className="text-rose-300">HTTP 403 Forbidden</code>.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300">Full Name</label>
              <input
                type="text"
                required
                placeholder="Alice Smith"
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">Email</label>
              <input
                type="email"
                required
                placeholder="alice@acme.co.uk"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">RBAC Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as ForemanRole)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={state.isCreatingUser}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {state.isCreatingUser ? "Adding..." : "Add Operator"}
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Local JWT Session Tester
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Mint a signed HS256 JWT via <code className="text-slate-200">/v1/auth/dev-token</code>{" "}
            and send <code>Authorization: Bearer</code> on all console requests:
          </p>

          <div className="mt-3 space-y-2.5">
            <input
              type="email"
              value={jwtEmail}
              onChange={(e) => setJwtEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <select
                value={jwtRole}
                onChange={(e) => setJwtRole(e.target.value as ForemanRole)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={state.isMintingToken}
                onClick={() =>
                  dispatch({
                    type: "MINT_AND_ACTIVATE_JWT",
                    email: jwtEmail,
                    role: jwtRole,
                  })
                }
                className="flex-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {state.isMintingToken ? "Minting..." : "Activate Signed JWT"}
              </button>

              <button
                type="button"
                onClick={() => dispatch({ type: "CLEAR_JWT_SESSION" })}
                className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-500"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <h2 className="text-lg font-semibold text-white">Tenant Operators &amp; Roles</h2>
        {state.users.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            No explicit user rows in this tenant yet. Add an operator above to assign RBAC roles.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-3 pr-4">Name</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {state.users.map((user) => {
                  const isBusy = state.busyUserId === user.id;
                  return (
                    <tr key={user.id}>
                      <td className="py-3 pr-4 font-medium text-white">{user.fullName}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-300">{user.email}</td>
                      <td className="py-3 pr-4">
                        <select
                          disabled={isBusy}
                          value={user.role}
                          onChange={(e) =>
                            dispatch({
                              type: "UPDATE_USER_ROLE",
                              userId: user.id,
                              role: e.target.value as ForemanRole,
                            })
                          }
                          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => dispatch({ type: "DELETE_USER", userId: user.id })}
                          className="rounded border border-rose-500/40 bg-rose-950/30 px-3 py-1 text-xs font-semibold text-rose-200 transition hover:bg-rose-900/60 disabled:opacity-50"
                        >
                          Remove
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
