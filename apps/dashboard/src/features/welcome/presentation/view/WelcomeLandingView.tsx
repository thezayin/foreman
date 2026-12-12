import Link from "next/link";

const ENTERPRISE_LOGOS = [
  "MERIDIAN TREASURY",
  "VECTRA CLOUD",
  "NORTHSTAR LABS",
  "KESTREL PAY",
  "AURELIA HEALTH",
  "HALCYON CAPITAL",
];

const DEPLOYMENT_TIERS = [
  {
    name: "Self-Hosted OSS",
    badge: "Most popular",
    price: "$0",
    period: "/month",
    quota: "Unlimited agents & policies",
    detail: "Docker Compose & Kubernetes ready · Local AES-256-GCM vault",
    ctaLabel: "Open Live Console",
    ctaHref: "/",
    highlighted: false,
  },
  {
    name: "Growth",
    badge: "Teams",
    price: "$49",
    period: "/month",
    quota: "Up to 25 active agents",
    detail: "Managed control plane · Slack & HMAC webhook approvals",
    ctaLabel: "Launch Console",
    ctaHref: "/agents",
    highlighted: false,
  },
  {
    name: "Business",
    badge: "Recommended",
    price: "$199",
    period: "/month",
    quota: "Up to 150 active agents",
    detail: "Multi-approver RBAC · 90-day tamper-evident audit retention",
    ctaLabel: "Configure Policies",
    ctaHref: "/policies",
    highlighted: true,
  },
  {
    name: "Scale",
    badge: "High throughput",
    price: "$499",
    period: "/month",
    quota: "Unlimited proxy throughput",
    detail: "Dedicated Go data-plane replicas · Atomic Redis spend caps",
    ctaLabel: "Review Budgets",
    ctaHref: "/budgets",
    highlighted: false,
  },
  {
    name: "Enterprise",
    badge: "Regulated",
    price: "Custom",
    period: "upon request",
    quota: "AWS KMS & Vault Transit",
    detail: "PostgreSQL RLS tenant isolation · EU/UK data residency & SLA",
    ctaLabel: "Inspect Security",
    ctaHref: "/team",
    highlighted: false,
  },
];

export function WelcomeLandingView() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/welcome" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 font-mono text-sm font-bold text-white shadow-sm">
              F
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-950">
              Foreman
            </span>
            <span className="hidden rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline-block">
              AI Agent Governance
            </span>
          </Link>

          <Link
            href="/"
            className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-amber-300"
          >
            Launch Console
          </Link>
        </div>
      </header>

      <section className="border-b border-slate-100 bg-gradient-to-b from-indigo-50/60 via-white to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Vendor-Neutral Proxy &amp; Policy Control Plane
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.12]">
              The governance layer to control, approve, and audit every AI agent action
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              Foreman sits inline between your agents and external APIs—enforcing plain-English
              OPA policies, injecting vaulted credentials at the edge, and recording a
              tamper-evident SHA-256 trail on every call.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/"
                className="rounded-lg bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-300"
              >
                Open Live Console
              </Link>
              <Link
                href="/policies"
                className="rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50"
              >
                Try Policy Studio
              </Link>
            </div>

            <p className="mt-4 text-xs text-slate-500">
              Works with OpenAI, Anthropic, MCP servers, Stripe, and custom REST tools · Zero
              agent code rewrite
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-2 font-mono text-xs text-slate-400">
                    foreman-gateway · POST /v1/proxy/v1/payouts
                  </span>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                  ENFORCING
                </span>
              </div>

              <div className="mt-4 space-y-3 font-mono text-xs">
                <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">create_payout · $250.00</span>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-bold text-emerald-300">
                      200 ALLOW
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Vault credential <code className="text-indigo-300">stripe_prod</code>{" "}
                    injected in memory · Budget remaining: $475.00
                  </p>
                </div>

                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-amber-100">create_payout · $7,500.00</span>
                    <span className="rounded bg-amber-400 px-2 py-0.5 font-bold text-slate-950">
                      202 HOLD
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-amber-200/90">
                    Rule matched: <em>&ldquo;Hold payouts exceeding $5,000&rdquo;</em> · Awaiting
                    human approval replay
                  </p>
                </div>

                <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-rose-100">mcp.call(&ldquo;drop_database&rdquo;)</span>
                    <span className="rounded bg-rose-500 px-2 py-0.5 font-bold text-white">
                      403 BLOCK
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-rose-200/90">
                    Blocked before upstream socket · Logged to SHA-256 audit chain
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-200 bg-slate-50/80 py-8">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
            Engineered for high-compliance engineering &amp; finance teams
          </p>
          <div className="mt-5 grid grid-cols-2 items-center justify-items-center gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {ENTERPRISE_LOGOS.map((brand) => (
              <span
                key={brand}
                className="rounded-md border border-slate-200/80 bg-white px-3.5 py-2 font-mono text-xs font-bold tracking-wider text-slate-500"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 font-mono text-sm font-bold text-indigo-700">
              01
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-950">
              Author guardrails without Rego boilerplate
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Write rules in plain English, test them against sample payloads in dry-run
              simulation, and sync compiled OPA bundles to Redis in one click.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 font-mono text-sm font-bold text-amber-800">
              02
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-950">
              Pause risky actions for human sign-off
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Intercept high-value transfers or writes with HTTP 202 HOLD, alert operators via
              signed webhooks, and replay approved requests idempotently.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 font-mono text-sm font-bold text-emerald-800">
              03
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-950">
              Keep API secrets completely out of prompts
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Agents authenticate with scoped <code className="text-slate-800">frm_</code>{" "}
              tokens while the Go gateway decrypts AES-256-GCM credentials only at dispatch.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-20 px-6 py-10">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-slate-100 shadow-lg">
              <p className="font-mono text-xs text-indigo-300">
                Plain-English Policy Studio · OPA Compiler
              </p>
              <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900 p-3.5 text-xs text-slate-200">
                &ldquo;Hold stripe payouts over 5000 and block drop_database&rdquo;
              </div>
              <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
{`package foreman.policy
import rego.v1

default decision := "ALLOW"
decision := "HOLD" if {
  to_number(input.payload.amount) > 5000
}`}
              </pre>
            </div>
          </div>

          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Policy Studio
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
              Compile, simulate, and enforce – in seconds
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                • <strong>Deterministic Rego Compilation:</strong> Translates thresholds and
                tool rules into versioned OPA policies.
              </li>
              <li>
                • <strong>Audit-Only Shadow Mode:</strong> Measure policy impact on live
                traffic before turning on enforcement.
              </li>
              <li>
                • <strong>Sub-Millisecond Redis Sync:</strong> Publish active policy bundles
                to every Go gateway worker instantly.
              </li>
            </ul>
            <Link
              href="/policies"
              className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
            >
              Open Policy Studio
            </Link>
          </div>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
              Human-in-the-Loop Approvals
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
              Approve held tool calls with one-click idempotent replay
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                • <strong>Encrypted Payload Staging:</strong> Held requests are sealed with
                tenant-scoped AES-256-GCM until reviewed.
              </li>
              <li>
                • <strong>Exactly-Once Upstream Replay:</strong> Approving decrypts in memory
                and replays once with duplicate-click protection.
              </li>
              <li>
                • <strong>Signed Webhook Alerts:</strong> Notify approvers via HMAC-SHA256
                webhooks or Slack channels the moment a ticket opens.
              </li>
            </ul>
            <Link
              href="/approvals"
              className="mt-6 inline-block rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
            >
              View Approvals Queue
            </Link>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                  PENDING APPROVAL
                </span>
                <span className="font-mono text-xs text-slate-500">
                  stripe · POST /v1/payouts
                </span>
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Agent: treasury-payout-bot (team: finance-ops)
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Reason: Payout amount ($7,500.00) exceeds $5,000.00 policy threshold
              </p>
              <div className="mt-5 flex items-center gap-2.5">
                <span className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white">
                  Approve &amp; Replay Upstream
                </span>
                <span className="rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700">
                  Reject
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-6 text-slate-100 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-emerald-400">
                  SHA-256 Hash Chain · VERIFIED
                </span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                  RLS + KMS ACTIVE
                </span>
              </div>
              <div className="mt-4 space-y-2 font-mono text-[11px] text-slate-300">
                <p>seq #12 · prev: 8a4f...91c0 → hash: 3e9b...d402</p>
                <p>seq #13 · prev: 3e9b...d402 → hash: 1f78...4686</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {["PostgreSQL RLS", "AWS KMS / Vault", "RBAC + JWT", "CSV & JSON Export"].map(
                  (badge) => (
                    <span
                      key={badge}
                      className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300"
                    >
                      {badge}
                    </span>
                  ),
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
              Cryptographic Audit &amp; Isolation
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950">
              Tamper-evident audit logs and multi-tenant isolation built in
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                • <strong>Chained SHA-256 Event Log:</strong> Every decision hashes the prior
                record to detect deletions or tampering.
              </li>
              <li>
                • <strong>PostgreSQL Row-Level Security:</strong> Strict per-tenant database
                isolation enforced on every query.
              </li>
              <li>
                • <strong>Envelope Key Wrapping:</strong> Supports local master keys, AWS KMS,
                and HashiCorp Vault Transit.
              </li>
            </ul>
            <Link
              href="/audit"
              className="mt-6 inline-block rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
            >
              Inspect Audit Chain
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-14 border-y border-indigo-950 bg-indigo-950 py-14 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 text-center md:grid-cols-3">
          <div>
            <p className="text-4xl font-extrabold text-amber-400">&lt; 5 ms</p>
            <p className="mt-2 text-sm font-semibold text-white">
              Go Data Plane proxy overhead
            </p>
            <p className="mt-1 text-xs text-indigo-200">
              In-memory OPA evaluation and Redis spend counters at the edge.
            </p>
          </div>
          <div>
            <p className="text-4xl font-extrabold text-amber-400">AES-256-GCM</p>
            <p className="mt-2 text-sm font-semibold text-white">
              Tenant-bound envelope encryption
            </p>
            <p className="mt-1 text-xs text-indigo-200">
              Credentials and held payloads are never stored or logged in plaintext.
            </p>
          </div>
          <div>
            <p className="text-4xl font-extrabold text-amber-400">7 Screens</p>
            <p className="mt-2 text-sm font-semibold text-white">
              Complete governance console
            </p>
            <p className="mt-1 text-xs text-indigo-200">
              Inventory, policies, approvals, budgets, audit exports, alerts, and RBAC.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-950">
            Deploy self-hosted or scale across every agent team
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Start immediately on your own infrastructure or upgrade for managed KMS and
            multi-team compliance.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {DEPLOYMENT_TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                tier.highlighted
                  ? "border-indigo-600 bg-indigo-50/40 shadow-lg ring-1 ring-indigo-600"
                  : "border-slate-200 bg-white shadow-sm"
              }`}
            >
              <div>
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    tier.highlighted
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {tier.badge}
                </span>
                <h3 className="mt-3 text-lg font-bold text-slate-950">{tier.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-slate-950">{tier.price}</span>
                  <span className="text-xs text-slate-500">{tier.period}</span>
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-800">{tier.quota}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{tier.detail}</p>
              </div>

              <Link
                href={tier.ctaHref}
                className={`mt-6 block rounded-lg px-3.5 py-2 text-center text-xs font-bold transition ${
                  tier.highlighted
                    ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                    : "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                }`}
              >
                {tier.ctaLabel}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-slate-950 py-16 text-white">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Every AI agent governed. Zero blind spots.
          </h2>
          <p className="mt-3 text-sm text-slate-300">
            Inspect live telemetry, test plain-English rules, or approve held actions in your
            local Foreman stack right now.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3.5">
            <Link
              href="/"
              className="rounded-lg bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
            >
              Enter Governance Console
            </Link>
            <Link
              href="/agents"
              className="rounded-lg border border-slate-700 bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:border-slate-500"
            >
              Register an Agent
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800 bg-slate-950 py-6 text-center text-xs text-slate-500">
        Foreman AI Agent Governance · Data Plane (:8080) · Control Plane (:8000) · Console
        (:3000)
      </footer>
    </div>
  );
}
