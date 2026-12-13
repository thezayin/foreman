import { expect, test } from "@playwright/test";

const TENANT_ID = "00000000-0000-0000-0000-000000000001";
const CONTROL_PLANE_URL =
  process.env.NEXT_PUBLIC_CONTROL_PLANE_URL ?? "http://localhost:8000";
const GATEWAY_URL = process.env.NEXT_PUBLIC_GATEWAY_URL ?? "http://localhost:8080";
const UPSTREAM_URL = process.env.E2E_UPSTREAM_URL ?? "http://127.0.0.1:9999";

test.describe("Foreman Governance Console E2E", () => {
  test("authenticates via /login with password and signs out cleanly", async ({ page }) => {
    await page.goto("/login");

    await expect(
      page.getByRole("heading", { name: "Sign in to Foreman" }),
    ).toBeVisible();

    await page.getByLabel("Work Email").fill("admin@acme.co.uk");
    await page.getByLabel("Password").fill("WrongPassword123!");
    await page.getByRole("button", { name: "Sign In to Console" }).click();

    await expect(page.getByRole("alert")).toContainText("Invalid email or password");

    await page.getByLabel("Password").fill("ForemanAdmin123!");
    await page.getByRole("button", { name: "Sign In to Console" }).click();

    await expect(
      page.getByRole("heading", { name: "Foreman Governance Console" }),
    ).toBeVisible();
    await expect(page.getByText("JWT Bearer")).toBeVisible();

    await page.getByRole("button", { name: "Sign Out" }).click();
    await expect(page.getByText("Dev Header")).toBeVisible();
  });

  test("renders live telemetry and all 7 governance routes", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Foreman Governance Console" }),
    ).toBeVisible();
    await expect(page.getByText("Data Plane (Go)")).toBeVisible();
    await expect(page.getByText("Control Plane (FastAPI)")).toBeVisible();

    await expect(page.getByRole("link", { name: /1\. Agent Inventory/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /2\. Plain-English Policy Studio/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /3\. Human Approvals Queue/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /4\. Spend & Budget Governance/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /5\. One-Click Audit Reports/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /6\. Approval Notifications/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /7\. Team RBAC & KMS/ })).toBeVisible();
  });

  test("enforces RBAC viewer restrictions and activates signed JWT session on /team", async ({
    page,
  }) => {
    const suffix = Date.now();
    await page.goto("/team");

    await expect(
      page.getByRole("heading", { name: "Team RBAC & Security Posture" }),
    ).toBeVisible();
    await expect(page.getByText("Envelope Key-Wrapping Provider")).toBeVisible();

    await page.locator("#active-rbac-role").selectOption("viewer");
    await expect(page.getByText("viewer").first()).toBeVisible();

    await page.getByPlaceholder("Alice Smith").fill(`Viewer Blocked ${suffix}`);
    await page.getByPlaceholder("alice@acme.co.uk").fill(`blocked-${suffix}@acme.co.uk`);
    await page.getByRole("button", { name: "Add Operator" }).click();

    await expect(page.getByText(/Role 'viewer' is not permitted/)).toBeVisible();

    await page.getByRole("button", { name: "Activate Signed JWT" }).click();
    await expect(page.getByText("JWT Bearer")).toBeVisible();

    await page.getByPlaceholder("Alice Smith").fill(`E2E Approver ${suffix}`);
    await page.getByPlaceholder("alice@acme.co.uk").fill(`approver-${suffix}@acme.co.uk`);
    await page.getByRole("button", { name: "Add Operator" }).click();

    await expect(
      page.getByRole("cell", { name: `approver-${suffix}@acme.co.uk` }),
    ).toBeVisible();
  });

  test("creates and deletes an HMAC notification channel with one-time secret reveal", async ({
    page,
  }) => {
    const suffix = Date.now();
    const channelName = `E2E Webhook ${suffix}`;

    await page.goto("/notifications");
    await expect(
      page.getByRole("heading", { name: "Approval Notification Channels" }),
    ).toBeVisible();

    await page.getByPlaceholder("e.g. Treasury Ops Slack").fill(channelName);
    await page.locator("form select").selectOption("hmac_webhook");
    await page
      .locator('input[type="url"]')
      .fill(`http://127.0.0.1:9998/webhooks/e2e-${suffix}`);
    await page.getByRole("button", { name: "Add Notification Channel" }).click();

    await expect(page.getByText(/One-Time HMAC Signing Secret/)).toBeVisible();
    await expect(page.getByRole("heading", { name: channelName })).toBeVisible();

    const card = page.locator("article", { hasText: channelName });
    await card.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByRole("heading", { name: channelName })).toHaveCount(0);
  });

  test("holds high-value payout at gateway and approves it in /approvals UI", async ({
    page,
    request,
  }) => {
    const suffix = Date.now();
    const adminHeaders = {
      "Content-Type": "application/json",
      "X-Tenant-ID": TENANT_ID,
      "X-User-Role": "admin",
    };

    const credRes = await request.post(`${CONTROL_PLANE_URL}/v1/vault/credentials`, {
      headers: adminHeaders,
      data: {
        name: `e2e-stripe-${suffix}`,
        provider: "stripe",
        plaintext_secret: "sk_test_e2e_vaulted",
        upstream_base_url: UPSTREAM_URL,
      },
    });
    expect(credRes.ok()).toBeTruthy();
    const credBody = (await credRes.json()) as { id: string };

    const agentRes = await request.post(`${CONTROL_PLANE_URL}/v1/agents`, {
      headers: adminHeaders,
      data: {
        name: `e2e-treasury-${suffix}`,
        team_name: "e2e-finance",
        default_credential_id: credBody.id,
        daily_budget_usd: 25.0,
      },
    });
    expect(agentRes.ok()).toBeTruthy();
    const agentBody = (await agentRes.json()) as { plaintext_token: string };

    const policyRes = await request.post(`${CONTROL_PLANE_URL}/v1/policies`, {
      headers: adminHeaders,
      data: {
        name: `e2e-hold-over-5000-${suffix}`,
        description: "Hold high-value payouts during E2E test",
        enforcement_mode: "enforce",
        english_prompt: "Hold payouts when amount exceeds 5000",
        clauses: [
          {
            effect: "HOLD",
            field_path: "payload.amount",
            operator: ">",
            threshold_value: 5000,
            reason: "Payout amount exceeds 5000 threshold",
          },
        ],
        test_cases: [],
      },
    });
    expect(policyRes.ok()).toBeTruthy();
    const policyBody = (await policyRes.json()) as {
      id: string;
      latest_version: { id: string } | null;
    };
    expect(policyBody.latest_version).not.toBeNull();
    if (!policyBody.latest_version) {
      throw new Error("Policy creation returned no latest_version");
    }

    const publishRes = await request.post(
      `${CONTROL_PLANE_URL}/v1/policies/${policyBody.id}/versions/${policyBody.latest_version.id}/publish`,
      { headers: adminHeaders },
    );
    expect(publishRes.ok()).toBeTruthy();

    const proxyRes = await request.post(`${GATEWAY_URL}/v1/proxy/v1/payouts`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${agentBody.plaintext_token}`,
        "X-Idempotency-Key": `e2e-idem-${suffix}`,
      },
      data: {
        tool_name: "create_payout",
        amount: 7500,
      },
    });
    expect(proxyRes.status()).toBe(202);
    const holdBody = (await proxyRes.json()) as {
      error: { code: string; message: string };
    };
    expect(holdBody.error.code).toBe("POLICY_HOLD_REQUIRED");

    await page.goto("/approvals");
    await expect(
      page.getByRole("heading", { name: "Human Approvals Queue" }),
    ).toBeVisible();

    const ticketCard = page.locator("article", {
      hasText: `e2e-idem-${suffix}`,
    });
    await expect(ticketCard).toBeVisible();
    await ticketCard.getByRole("button", { name: "Approve & Replay Upstream" }).click();

    await expect(
      ticketCard.getByText("Upstream Replay Status: HTTP 200"),
    ).toBeVisible();
  });
});
