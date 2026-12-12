import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const TRUST_BRANDS = [
  "MERIDIAN",
  "VECTRA CLOUD",
  "NORTHSTAR",
  "KESTREL PAY",
  "AURELIA",
  "HALCYON",
  "STRATOS AI",
  "VERIDIAN",
];

const PRICING_PLANS = [
  {
    name: "Free",
    tag: null,
    price: "$0",
    unit: "/month",
    primaryMetric: "5,000",
    primarySub: "proxied tool calls/month",
    secondarySub: "Up to 3 agents · Local AES-256-GCM vault",
    ctaText: "Get started",
    href: "/",
    featured: false,
  },
  {
    name: "Starter",
    tag: null,
    price: "$29",
    unit: "/month",
    primaryMetric: "50,000",
    primarySub: "proxied tool calls/month",
    secondarySub: "No daily rate cap · Slack & webhook alerts",
    ctaText: "Get started",
    href: "/agents",
    featured: false,
  },
  {
    name: "Essential",
    tag: "Most popular",
    price: "$79",
    unit: "/month",
    primaryMetric: "250,000",
    primarySub: "proxied tool calls/month",
    secondarySub: "Plain-English Policy Studio & RBAC roles",
    ctaText: "Get started",
    href: "/policies",
    featured: true,
  },
  {
    name: "Premium",
    tag: null,
    price: "$199",
    unit: "/month",
    primaryMetric: "1,000,000",
    primarySub: "proxied tool calls/month",
    secondarySub: "SHA-256 audit export & budget hard caps",
    ctaText: "Get started",
    href: "/audit",
    featured: false,
  },
  {
    name: "Custom",
    tag: null,
    price: "Custom",
    unit: "Upon request",
    primaryMetric: "Unlimited",
    primarySub: "AWS KMS, Vault Transit & PostgreSQL RLS",
    secondarySub: "Dedicated EU/UK residency & white-glove onboarding",
    ctaText: "Inspect security",
    href: "/team",
    featured: false,
  },
];

const REVIEW_BADGES = [
  { score: "4.9 / 5", count: "120+ reviews", source: "Platform Engineering" },
  { score: "4.8 / 5", count: "250+ reviews", source: "Security & Risk" },
  { score: "4.9 / 5", count: "500+ deployments", source: "AI Infrastructure" },
];

export function WelcomeLandingView() {
  return (
    <div className={`${jakarta.className} min-h-screen bg-white text-black selection:bg-[#FFE97A] selection:text-black`}>
      <header className="sticky top-0 z-40 border-b border-black/[0.06] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-6 py-4">
          <Link href="/welcome" className="group flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#857AEB] text-white shadow-xs transition group-hover:bg-[#1860F0]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className="h-4 w-4"
              >
                <rect x="4" y="4" width="7" height="7" rx="1.5" />
                <rect x="13" y="13" width="7" height="7" rx="1.5" />
                <path d="M11 7.5h3.5A2 2 0 0 1 16.5 9.5V13" />
              </svg>
            </span>
            <span className="text-[22px] font-extrabold tracking-tight text-black lowercase">
              foreman
            </span>
          </Link>

          <Link
            href="/"
            className="rounded-full bg-[#1860F0] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#124ec7]"
          >
            Try for free
          </Link>
        </div>
      </header>

      <section className="overflow-hidden pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="mx-auto grid max-w-[1180px] items-center gap-12 px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="text-[40px] leading-[1.1] font-extrabold tracking-[-0.03em] text-black sm:text-[52px]">
              The best governance platform to control, approve, and audit your AI agents
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-[1.6] text-neutral-600">
              Foreman helps you enforce plain-English policies, inject vaulted credentials, and
              approve high-risk actions – so every agent call is safe by default.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/"
                className="rounded-full bg-[#1860F0] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#124ec7]"
              >
                Start Free Console
              </Link>
              <Link
                href="/policies"
                className="rounded-full border-2 border-black bg-white px-7 py-3 text-sm font-bold text-black transition hover:bg-neutral-100"
              >
                Open Policy Studio
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-[28px] bg-[#B7A8FF] p-6 sm:p-8">
              <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-[0_20px_50px_rgba(0,0,0,0.12)]">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#857AEB]" />
                    <span className="text-xs font-bold text-black">
                      Live Gateway Enforcement
                    </span>
                  </div>
                  <span className="rounded-full bg-[#FFE97A] px-3 py-0.5 text-[11px] font-extrabold text-black">
                    eu-west-2 · &lt;5ms
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-neutral-200/90 bg-neutral-50/70 p-3.5">
                    <div>
                      <p className="text-xs font-bold text-black">
                        stripe.create_payout · $250.00
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        Vault key injected · Daily spend $1.20 / $50.00
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-900">
                      ALLOW
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border-2 border-[#857AEB] bg-[#F5F3FF] p-3.5">
                    <div>
                      <p className="text-xs font-bold text-black">
                        stripe.create_payout · $7,500.00
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-600">
                        Paused for human sign-off · AES-256-GCM sealed
                      </p>
                    </div>
                    <span className="rounded-full bg-[#FFE97A] px-3 py-1 text-[11px] font-extrabold text-black">
                      202 HOLD
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-neutral-200/90 bg-white p-3.5">
                    <div>
                      <p className="text-xs font-bold text-black">
                        mcp.drop_database(&ldquo;users&rdquo;)
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        Blocked before upstream · Recorded to SHA-256 chain
                      </p>
                    </div>
                    <span className="rounded-full bg-black px-3 py-1 text-[11px] font-extrabold text-white">
                      BLOCK
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/95 px-4 py-3 shadow-sm">
                  <p className="text-[11px] font-semibold text-neutral-500">Vault Leakage</p>
                  <p className="mt-0.5 text-base font-extrabold text-black">0 Secrets Exposed</p>
                </div>
                <div className="rounded-xl bg-[#FFE97A] px-4 py-3 shadow-sm">
                  <p className="text-[11px] font-semibold text-black/70">Audit Integrity</p>
                  <p className="mt-0.5 text-base font-extrabold text-black">SHA-256 Verified</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-neutral-100 bg-[#FAFAFC] py-10">
        <div className="mx-auto max-w-[1180px] px-6">
          <p className="text-center text-sm font-semibold text-neutral-500">
            Built for engineering, security, and treasury teams deploying autonomous agents
          </p>
          <div className="mt-6 grid grid-cols-2 items-center justify-items-center gap-6 sm:grid-cols-4 lg:grid-cols-8">
            {TRUST_BRANDS.map((brand) => (
              <span
                key={brand}
                className="text-xs font-extrabold tracking-[0.14em] text-neutral-400 transition hover:text-black"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-6 py-20">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#B7A8FF]/35 text-[#1860F0]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
                <path d="M12 3l8 4v6c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4z" />
              </svg>
            </div>
            <h3 className="mt-5 text-xl font-extrabold tracking-tight text-black">
              Author and launch guardrails without friction
            </h3>
            <p className="mt-2.5 text-[15px] leading-relaxed text-neutral-600">
              Create and enforce OPA policies fast with plain-English rule compilation,
              dry-run payload simulation, and instant Redis sync across workers.
            </p>
          </div>

          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFE97A] text-black">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
                <circle cx="12" cy="12" r="9" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <h3 className="mt-5 text-xl font-extrabold tracking-tight text-black">
              Pause high-stakes actions for human sign-off
            </h3>
            <p className="mt-2.5 text-[15px] leading-relaxed text-neutral-600">
              Intercept sensitive payouts or writes using HTTP 202 HOLD, alert reviewers via
              HMAC webhooks, and replay approved requests once upstream.
            </p>
          </div>

          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1860F0]/12 text-[#1860F0]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-5 w-5">
                <rect x="4" y="11" width="16" height="9" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </div>
            <h3 className="mt-5 text-xl font-extrabold tracking-tight text-black">
              Maximize safety with zero-trust credential brokering
            </h3>
            <p className="mt-2.5 text-[15px] leading-relaxed text-neutral-600">
              Issue scoped <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-bold text-black">frm_</code>{" "}
              agent tokens while AES-256-GCM secrets stay encrypted until edge dispatch.
            </p>
          </div>
        </div>

        <div className="mt-16 overflow-hidden rounded-[28px] bg-[#B7A8FF] p-8 sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-black sm:text-4xl">
                Everything you need in one AI agent governance platform
              </h2>
              <p className="mt-3 text-base text-black/80">
                7 live operator screens, Go Data Plane proxy, FastAPI Control Plane, and a
                typed Python SDK ready out of the box.
              </p>
              <Link
                href="/"
                className="mt-6 inline-block rounded-full bg-black px-7 py-3.5 text-sm font-bold text-white transition hover:bg-neutral-800"
              >
                Try for free
              </Link>
            </div>

            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white/95 p-5 shadow-lg">
                {[
                  { label: "1. Agent Inventory", status: "Kill Switch Ready" },
                  { label: "2. Policy Studio", status: "English → Rego" },
                  { label: "3. Approvals Queue", status: "202 Replay" },
                  { label: "4. Spend Budgets", status: "Redis Atomic Caps" },
                  { label: "5. Audit Reports", status: "SHA-256 Chain" },
                  { label: "6. Notifications & RBAC", status: "JWT + HMAC" },
                ].map((screen) => (
                  <div
                    key={screen.label}
                    className="rounded-xl border border-neutral-200/80 bg-[#FAFAFC] p-3"
                  >
                    <p className="text-xs font-extrabold text-black">{screen.label}</p>
                    <p className="mt-1 text-[11px] font-semibold text-[#1860F0]">
                      {screen.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] space-y-24 px-6 py-10">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-black sm:text-[38px]">
              Design, Customize, Enforce – with Plain-English Rules
            </h2>
            <p className="mt-3.5 text-base text-neutral-600">
              Write, simulate, and publish deterministic guardrails in seconds with Foreman’s
              Policy Studio:
            </p>
            <ul className="mt-5 space-y-3 text-[15px] text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[#1860F0]" />
                <span>Compile natural-language rules into versioned OPA Rego modules.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[#1860F0]" />
                <span>Dry-run sample JSON payloads before publishing to production traffic.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[#1860F0]" />
                <span>Run in audit-only shadow mode to measure impact safely.</span>
              </li>
            </ul>
            <Link
              href="/policies"
              className="mt-7 inline-block rounded-full bg-[#1860F0] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#124ec7]"
            >
              Start using Policy Studio
            </Link>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[24px] bg-[#F3F1FF] p-6 sm:p-8">
              <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#B7A8FF]/40 px-3 py-1 text-xs font-bold text-black">
                    Plain-English Prompt
                  </span>
                  <span className="text-xs font-bold text-[#1860F0]">v1 · ACTIVE</span>
                </div>
                <p className="mt-3 rounded-xl bg-neutral-50 p-3 text-xs font-semibold text-black">
                  &ldquo;Hold stripe payouts over 5000 and block drop_database&rdquo;
                </p>
                <pre className="mt-3 overflow-x-auto rounded-xl bg-black p-4 font-mono text-[11px] leading-relaxed text-[#FFE97A]">
{`package foreman.policy
import rego.v1

default decision := "ALLOW"
decision := "HOLD" if {
  to_number(input.payload.amount) > 5000
}`}
                </pre>
              </div>
            </div>
          </div>
        </div>

        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-6">
            <div className="rounded-[24px] bg-[#FFE97A]/55 p-6 sm:p-8">
              <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#FFE97A] px-3 py-1 text-xs font-extrabold text-black">
                    PENDING APPROVAL · 202 HOLD
                  </span>
                  <span className="font-mono text-xs text-neutral-500">POST /v1/payouts</span>
                </div>
                <p className="mt-3 text-sm font-bold text-black">
                  Agent: treasury-payout-bot (finance-ops)
                </p>
                <p className="mt-1 text-xs text-neutral-600">
                  Policy matched: Payout ($7,500.00) exceeds $5,000.00 threshold
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  <span className="rounded-full bg-[#1860F0] px-4 py-2 text-xs font-bold text-white">
                    Approve &amp; Replay Upstream
                  </span>
                  <span className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold text-black">
                    Reject
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-6">
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-black sm:text-[38px]">
              Automate approvals that keep high-risk actions safe
            </h2>
            <p className="mt-3.5 text-base text-neutral-600">
              Set your thresholds once, and let Foreman route sensitive calls automatically:
            </p>
            <ul className="mt-5 space-y-3 text-[15px] text-neutral-700">
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[#857AEB]" />
                <span>
                  <strong>Encrypt held payloads at rest:</strong> Sealed with tenant-bound
                  AES-256-GCM until an operator reviews them.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[#857AEB]" />
                <span>
                  <strong>Alert approvers in real time:</strong> Dispatch signed HMAC-SHA256
                  webhooks or Slack notifications immediately.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full bg-[#857AEB]" />
                <span>
                  <strong>Replay idempotently once:</strong> Approving decrypts in memory and
                  executes upstream with duplicate-click protection.
                </span>
              </li>
            </ul>
            <Link
              href="/approvals"
              className="mt-7 inline-block rounded-full bg-[#1860F0] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#124ec7]"
            >
              Open Approvals Queue
            </Link>
          </div>
        </div>

        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-3xl leading-tight font-extrabold tracking-tight text-black sm:text-[38px]">
              Highest data protection that builds trust
            </h2>
            <p className="mt-3.5 text-base text-neutral-600">
              Security and compliance teams demand verifiable proof — Foreman builds it into
              every database row and proxy request:
            </p>
            <ul className="mt-5 grid grid-cols-1 gap-2.5 text-[15px] font-semibold text-black sm:grid-cols-2">
              <li className="flex items-center gap-2 rounded-xl bg-[#FAFAFC] px-3.5 py-2.5">
                <span className="text-[#1860F0]">✓</span> PostgreSQL RLS Isolation
              </li>
              <li className="flex items-center gap-2 rounded-xl bg-[#FAFAFC] px-3.5 py-2.5">
                <span className="text-[#1860F0]">✓</span> EU/UK Data Residency
              </li>
              <li className="flex items-center gap-2 rounded-xl bg-[#FAFAFC] px-3.5 py-2.5">
                <span className="text-[#1860F0]">✓</span> AWS KMS &amp; Vault Transit
              </li>
              <li className="flex items-center gap-2 rounded-xl bg-[#FAFAFC] px-3.5 py-2.5">
                <span className="text-[#1860F0]">✓</span> Tamper-Evident SHA-256
              </li>
            </ul>
            <Link
              href="/audit"
              className="mt-7 inline-block rounded-full border-2 border-black px-6 py-2.5 text-sm font-bold text-black transition hover:bg-neutral-100"
            >
              Verify Audit Chain
            </Link>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-[24px] bg-[#B7A8FF]/35 p-6 sm:p-8">
              <div className="rounded-2xl border border-black/10 bg-white p-5 shadow-md">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                  <span className="text-xs font-extrabold text-black">
                    Cryptographic Audit Ledger
                  </span>
                  <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold text-emerald-900">
                    CHAIN VALID · 0 GAPS
                  </span>
                </div>
                <div className="mt-3.5 space-y-2 font-mono text-[11px] text-neutral-700">
                  <div className="rounded-lg bg-neutral-50 p-2.5">
                    #12 · ALLOW · hash: <span className="font-bold text-black">3e9b...d402</span>
                  </div>
                  <div className="rounded-lg bg-neutral-50 p-2.5">
                    #13 · BLOCK · prev: 3e9b...d402 →{" "}
                    <span className="font-bold text-[#1860F0]">1f78...4686</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-6 py-20">
        <div className="grid gap-8 rounded-[28px] border border-neutral-200 bg-[#FAFAFC] p-10 text-center md:grid-cols-3">
          <div>
            <p className="text-4xl font-extrabold tracking-tight text-[#1860F0] sm:text-5xl">
              &lt; 5 ms
            </p>
            <p className="mt-2 text-base font-bold text-black">
              Go Data Plane proxy latency
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              In-memory OPA Rego evaluation and atomic Redis budget checks at the edge.
            </p>
          </div>

          <div>
            <p className="text-4xl font-extrabold tracking-tight text-black sm:text-5xl">
              AES-256
            </p>
            <p className="mt-2 text-base font-bold text-black">
              GCM envelope encryption
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              Tenant-scoped AAD key wrapping via AWS KMS, Vault Transit, or local master key.
            </p>
          </div>

          <div>
            <p className="text-4xl font-extrabold tracking-tight text-[#857AEB] sm:text-5xl">
              100%
            </p>
            <p className="mt-2 text-base font-bold text-black">
              Chained SHA-256 audit trail
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              Every ALLOW, HOLD, and BLOCK decision hashed and exportable in JSON or CSV.
            </p>
          </div>
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/"
            className="inline-block rounded-full border-2 border-black px-6 py-2.5 text-sm font-bold text-black transition hover:bg-neutral-100"
          >
            View full governance console
          </Link>
        </div>
      </section>

      <section className="bg-[#FAFAFC] py-20">
        <div className="mx-auto max-w-[1180px] px-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative flex flex-col justify-between rounded-2xl bg-white p-6 transition ${
                  plan.featured
                    ? "border-2 border-[#1860F0] shadow-[0_16px_40px_rgba(24,96,240,0.12)]"
                    : "border border-neutral-200 shadow-xs"
                }`}
              >
                <div>
                  <div className="min-h-[26px]">
                    {plan.tag && (
                      <span className="inline-block rounded-full bg-[#FFE97A] px-3 py-0.5 text-[11px] font-extrabold text-black">
                        {plan.tag}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-xl font-extrabold text-black">{plan.name}</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold tracking-tight text-black">
                      {plan.price}
                    </span>
                    <span className="text-xs font-medium text-neutral-500">{plan.unit}</span>
                  </div>

                  <div className="my-5 border-t border-neutral-100" />

                  <p className="text-lg font-extrabold text-black">{plan.primaryMetric}</p>
                  <p className="mt-0.5 text-xs font-semibold text-neutral-700">
                    {plan.primarySub}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-neutral-500">
                    {plan.secondarySub}
                  </p>
                </div>

                <Link
                  href={plan.href}
                  className={`mt-7 block rounded-full py-2.5 text-center text-xs font-bold transition ${
                    plan.featured
                      ? "bg-[#1860F0] text-white hover:bg-[#124ec7]"
                      : "border border-black bg-white text-black hover:bg-black hover:text-white"
                  }`}
                >
                  {plan.ctaText}
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            {REVIEW_BADGES.map((badge) => (
              <div
                key={badge.source}
                className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white px-5 py-4"
              >
                <div>
                  <p className="text-sm font-extrabold text-black">{badge.score}</p>
                  <p className="text-xs text-neutral-500">{badge.source}</p>
                </div>
                <span className="rounded-full bg-[#F3F1FF] px-3 py-1 text-xs font-bold text-[#857AEB]">
                  {badge.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1180px] px-6 py-20">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
          Chosen and trusted by engineering &amp; platform teams
        </h2>

        <div className="mx-auto mt-10 max-w-3xl rounded-[28px] bg-[#F3F1FF] p-8 sm:p-10">
          <p className="text-lg leading-relaxed font-medium text-black">
            &ldquo;Giving autonomous agents access to payment and production APIs used to be a
            non-starter for our security review. Putting Foreman in front of our tools gave us
            instant policy holds, vaulted keys, and a verifiable audit trail in one afternoon —
            now it just works.&rdquo;
          </p>
          <div className="mt-6 flex items-center gap-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#857AEB] text-sm font-extrabold text-white">
              DH
            </span>
            <div>
              <p className="text-sm font-extrabold text-black">Daniel Harper</p>
              <p className="text-xs font-medium text-neutral-600">
                Principal Platform Architect · Meridian Treasury
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#B7A8FF] py-20">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <h2 className="text-4xl leading-tight font-extrabold tracking-tight text-black sm:text-5xl">
            Unlimited agents. Zero blind spots.
          </h2>
          <p className="mt-3 text-base font-medium text-black/80">
            Open your live Foreman Governance Console to test policies, approve held actions,
            and inspect the cryptographic audit trail.
          </p>
          <div className="mt-8">
            <Link
              href="/"
              className="inline-block rounded-full bg-[#1860F0] px-8 py-4 text-sm font-bold text-white shadow-md transition hover:bg-[#124ec7]"
            >
              Start for free
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-black py-8 text-white">
        <div className="mx-auto flex max-w-[1180px] flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#857AEB] text-white">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className="h-3.5 w-3.5"
              >
                <rect x="4" y="4" width="7" height="7" rx="1.5" />
                <rect x="13" y="13" width="7" height="7" rx="1.5" />
                <path d="M11 7.5h3.5A2 2 0 0 1 16.5 9.5V13" />
              </svg>
            </span>
            <span className="text-lg font-extrabold tracking-tight lowercase">foreman</span>
          </div>

          <p className="text-xs text-neutral-400">
            Copyright © 2026 Foreman AI Governance · Data Plane (:8080) · Control Plane (:8000)
          </p>
        </div>
      </footer>
    </div>
  );
}
