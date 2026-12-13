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
  const [invitePassword, setInvitePassword] = useState("");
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
        password: invitePassword.trim() || undefined,
      },
    });
    setInviteEmail("");
    setInviteName("");
    setInvitePassword("");
  }

  return (
    <main className={`min-h-screen bg-white text-black`}>
      <div className="mx-auto max-w-[1140px] px-6 py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <span className="inline-block rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-extrabold text-black">
              Screen 7 · OIDC/JWT Authentication, RBAC &amp; Envelope KMS
            </span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.02em] text-black">
              Team RBAC &amp; Security Posture
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Manage tenant operator roles (
              <code className="font-bold text-black">admin</code>,{" "}
              <code className="font-bold text-black">approver</code>,{" "}
              <code className="font-bold text-black">auditor</code>,{" "}
              <code className="font-bold text-black">viewer</code>), mint signed JWT sessions, and
              inspect active KMS envelope wrapping.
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
              href="/notifications"
              className="rounded-full border border-black/15 bg-white px-3.5 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
            >
              Notifications
            </Link>
            <button
              type="button"
              onClick={() => dispatch({ type: "LOAD_TEAM_CONTEXT" })}
              disabled={state.isLoading}
              className="rounded-full bg-[#1860F0] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
            >
              {state.isLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        <SessionRoleBar onSessionChange={() => dispatch({ type: "LOAD_TEAM_CONTEXT" })} />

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

        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Verified Control Plane Principal
            </p>
            {state.principal ? (
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Identity</span>
                  <span className="font-mono font-bold text-black">{state.principal.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Enforced Role</span>
                  <span className="rounded-full bg-[#F3F1FF] px-2.5 py-0.5 font-mono text-xs font-extrabold text-black">
                    {state.principal.role}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Auth Method</span>
                  <span className="font-mono font-bold text-[#1860F0]">
                    {state.principal.authMethod}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Tenant ID</span>
                  <span className="font-mono text-xs text-neutral-700">
                    {state.principal.tenantId}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-neutral-500">Loading verified principal...</p>
            )}
          </div>

          <div className="rounded-[24px] border border-black/10 bg-[#F3F1FF]/70 p-6">
            <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
              Envelope Key-Wrapping Provider
            </p>
            {state.kms ? (
              <div className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Active KMS Backend</span>
                  <span className="rounded-full bg-[#FFE97A] px-2.5 py-0.5 font-mono text-xs font-extrabold text-black">
                    {state.kms.kmsProvider}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Data Encryption</span>
                  <span className="font-mono font-bold text-black">
                    {state.kms.envelopeAlgorithm}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Tenant AAD Isolation</span>
                  <span className="font-mono font-bold text-[#1860F0]">
                    {state.kms.tenantAadBinding}
                  </span>
                </div>
                <p className="pt-1 text-xs text-neutral-600">
                  Supports <code className="font-bold text-black">local</code>,{" "}
                  <code className="font-bold text-black">aws_kms</code> (SigV4), and{" "}
                  <code className="font-bold text-black">vault_transit</code> via{" "}
                  <code className="font-bold text-black">KMS_PROVIDER</code>.
                </p>
              </div>
            ) : (
              <p className="mt-3 text-xs text-neutral-500">Loading KMS status...</p>
            )}
          </div>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-5">
          <form
            onSubmit={onInviteSubmit}
            className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6 lg:col-span-3"
          >
            <h2 className="text-lg font-extrabold text-black">Add Tenant Operator</h2>
            <p className="mt-1 text-xs text-neutral-600">
              Requires <code className="font-bold text-black">admin</code> role. Non-admins
              receive <code className="font-bold text-rose-700">HTTP 403 Forbidden</code>.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-black">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Alice Smith"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-black">Email</label>
                <input
                  type="email"
                  required
                  placeholder="alice@acme.co.uk"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-black">RBAC Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as ForemanRole)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm font-semibold text-black focus:border-[#1860F0] focus:outline-none"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-black">
                  Initial Password (Optional)
                </label>
                <input
                  type="password"
                  minLength={8}
                  placeholder="Min. 8 characters"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={state.isCreatingUser}
                className="rounded-full bg-[#1860F0] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
              >
                {state.isCreatingUser ? "Adding..." : "Add Operator"}
              </button>
            </div>
          </form>

          <div className="rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6 lg:col-span-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-neutral-600">
              Local JWT Session Tester
            </h2>
            <p className="mt-1 text-xs text-neutral-600">
              Mint a signed HS256 JWT via{" "}
              <code className="font-bold text-black">/v1/auth/dev-token</code> and send{" "}
              <code className="font-bold text-black">Authorization: Bearer</code> on all console
              requests:
            </p>

            <div className="mt-3 space-y-2.5">
              <input
                type="email"
                value={jwtEmail}
                onChange={(e) => setJwtEmail(e.target.value)}
                className="w-full rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs text-black focus:border-[#1860F0] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <select
                  value={jwtRole}
                  onChange={(e) => setJwtRole(e.target.value as ForemanRole)}
                  className="rounded-full border border-black/15 bg-white px-3 py-1.5 font-mono text-xs font-bold text-black focus:border-[#1860F0] focus:outline-none"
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
                  className="flex-1 rounded-full bg-black px-3 py-1.5 text-xs font-bold text-white transition hover:bg-neutral-800 disabled:opacity-50"
                >
                  {state.isMintingToken ? "Minting..." : "Activate Signed JWT"}
                </button>

                <button
                  type="button"
                  onClick={() => dispatch({ type: "CLEAR_JWT_SESSION" })}
                  className="rounded-full border border-black/15 bg-white px-3 py-1.5 text-xs font-bold text-black hover:bg-[#FAFAFC]"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 rounded-[24px] border border-black/10 bg-[#FAFAFC] p-6">
          <h2 className="text-lg font-extrabold text-black">Tenant Operators &amp; Roles</h2>
          {state.users.length === 0 ? (
            <p className="mt-4 text-sm text-neutral-600">
              No explicit user rows in this tenant yet. Add an operator above to assign RBAC roles.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-2xl border border-black/10 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-black/10 bg-[#FAFAFC] text-xs font-extrabold uppercase text-neutral-500">
                  <tr>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {state.users.map((user) => {
                    const isBusy = state.busyUserId === user.id;
                    return (
                      <tr key={user.id}>
                        <td className="py-3 px-4 font-bold text-black">{user.fullName}</td>
                        <td className="py-3 px-4 font-mono text-xs text-neutral-700">
                          {user.email}
                        </td>
                        <td className="py-3 px-4">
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
                            className="rounded-full border border-black/15 bg-white px-3 py-1 font-mono text-xs font-bold text-black focus:border-[#1860F0] focus:outline-none"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {r}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => dispatch({ type: "DELETE_USER", userId: user.id })}
                            className="rounded-full bg-rose-600 px-3.5 py-1 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-50"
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
      </div>
    </main>
  );
}
