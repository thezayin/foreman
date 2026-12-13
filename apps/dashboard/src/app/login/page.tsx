"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { ForemanRole, saveForemanSession } from "@/core/auth/sessionStore";
import { getAppEnvConfig } from "@/core/config/env";

interface LoginApiResponse {
  readonly access_token: string;
  readonly token_type: string;
  readonly expires_in: number;
  readonly user_id: string;
  readonly tenant_id: string;
  readonly email: string;
  readonly full_name: string;
  readonly role: ForemanRole;
}

export default function LoginPage() {
  const router = useRouter();
  const env = getAppEnvConfig();

  const [email, setEmail] = useState("admin@acme.co.uk");
  const [password, setPassword] = useState("");
  const [tenantId, setTenantId] = useState(env.defaultTenantId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const baseUrl = env.controlPlaneBaseUrl.replace(/\/+$/, "");
      const res = await fetch(`${baseUrl}/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          tenant_id: tenantId.trim() || null,
        }),
      });

      const payload = (await res.json()) as Partial<LoginApiResponse> & { detail?: string };
      if (!res.ok || !payload.access_token || !payload.role || !payload.tenant_id) {
        setErrorMessage(payload.detail ?? "Invalid email or password.");
        setIsSubmitting(false);
        return;
      }

      saveForemanSession({
        tenantId: payload.tenant_id,
        email: payload.email ?? email.trim(),
        role: payload.role,
        accessToken: payload.access_token,
      });

      router.push("/");
    } catch {
      setErrorMessage("Unable to reach Foreman Control Plane. Check that port 8000 is healthy.");
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col justify-between bg-white px-6 py-10 text-black">
      <header className="mx-auto flex w-full max-w-[1140px] items-center justify-between">
        <Link href="/welcome" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-black font-mono text-sm font-extrabold text-white">
            F
          </span>
          <span className="text-lg font-extrabold tracking-tight text-black">Foreman</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            href="/welcome"
            className="rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-bold text-black transition hover:bg-[#FAFAFC]"
          >
            Product Overview
          </Link>
        </div>
      </header>

      <section className="mx-auto my-10 w-full max-w-[460px]">
        <div className="rounded-[28px] border border-black/10 bg-[#FAFAFC] p-8 shadow-sm">
          <span className="inline-block rounded-full bg-[#FFE97A] px-3 py-1 text-xs font-extrabold text-black">
            Operator Console Sign In
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.02em] text-black">
            Sign in to Foreman
          </h1>
          <p className="mt-1.5 text-sm text-neutral-600">
            Authenticate with your tenant operator credentials to mint a signed RBAC session JWT.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold text-black">
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@acme.co.uk"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold text-black">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm text-black placeholder-neutral-400 focus:border-[#1860F0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-tenant" className="block text-xs font-bold text-black">
                Workspace Tenant ID
              </label>
              <input
                id="login-tenant"
                type="text"
                value={tenantId}
                onChange={(e) => setTenantId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 font-mono text-xs text-neutral-700 focus:border-[#1860F0] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-full bg-[#1860F0] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#124ec7] disabled:opacity-50"
            >
              {isSubmitting ? "Signing in..." : "Sign In to Console"}
            </button>
          </form>

          <div className="mt-6 rounded-2xl border border-black/10 bg-[#F3F1FF]/80 p-4 text-xs text-neutral-700">
            <p className="font-extrabold text-black">Security Enforcement</p>
            <p className="mt-1">
              Every session issues a tenant-scoped HS256 JWT verified against PostgreSQL Row-Level
              Security and RBAC permissions.
            </p>
          </div>
        </div>
      </section>

      <footer className="mx-auto flex w-full max-w-[1140px] flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-5 text-xs text-neutral-500">
        <span>Foreman AI Agent Governance &amp; Policy Control Plane</span>
        <span className="font-mono">PBKDF2-SHA256 · AES-256-GCM · SHA-256 Audit Chain</span>
      </footer>
    </main>
  );
}
