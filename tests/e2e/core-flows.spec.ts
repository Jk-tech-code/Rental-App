import { test, expect } from "@playwright/test";

const BASE = "http://127.0.0.1:3003";
const SUPABASE_URL = "https://pcbgfbzsighxxsjdzbrx.supabase.co";
const PUBLISHABLE_KEY = "sb_publishable__IuOsXZq5EuoCh6WeUtYfg_uRiInUbO";

/**
 * Core flows from docs/PLAN.md: login, record payment, view arrears.
 * Uses the real Supabase session obtained via password grant so a fresh,
 * unrotated refresh token is used for the whole test.
 */
test("login, record payment and view arrears", async ({ page }) => {
  // Login via Supabase Auth and seed the session cookie for the app.
  const authRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "info.jktechcode@gmail.com",
      password: "Admin@2027",
    }),
  });
  expect(authRes.ok).toBe(true);
  const auth = await authRes.json();

  const session = {
    access_token: auth.access_token,
    refresh_token: auth.refresh_token,
    expires_in: auth.expires_in,
    expires_at: Math.floor(Date.now() / 1000) + auth.expires_in,
    token_type: "bearer",
    user: auth.user,
  };
  // @supabase/ssr chunked encoding uses a `base64-` prefix.
  const cookieValue = `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
  await page.context().addCookies([
    {
      name: "sb-pcbgfbzsighxxsjdzbrx-auth-token",
      value: cookieValue,
      domain: "127.0.0.1",
      path: "/",
      sameSite: "Lax",
      secure: false,
    },
  ]);

  // View dashboard (arrears section) and confirm the role-aware nav.
  await page.goto(`${BASE}/dashboard`);
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Owing most" })).toBeVisible();

  // Record a payment.
  await page.goto(`${BASE}/payments/new`);
  await expect(page.locator('label[for="tenancy_id"]')).toBeVisible();
  await expect(page.locator('label[for="amount"]')).toBeVisible();
  await page.selectOption('select[name="tenancy_id"]', { index: 1 });
  await page.fill('input[name="amount"]', "5000");
  await page.selectOption('select[name="method"]', "mpesa");
  const reference = `E2E${Date.now()}`;
  await page.fill('input[name="reference"]', reference);
  await page.fill('input[name="paid_on"]', new Date().toISOString().slice(0, 10));
  // Target by name: the header's "Sign out" button is also type=submit.
  await page.getByRole("button", { name: "Record payment" }).click();
  await expect(page.getByText("Payment recorded.")).toBeVisible({ timeout: 15000 });

  // Verify the payment appears and arrears are shown.
  await page.goto(`${BASE}/payments`);
  await expect(page.getByText(reference)).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("heading", { name: "Owing most" })).toBeVisible();
});
