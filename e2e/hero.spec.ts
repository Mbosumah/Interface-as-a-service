import { expect, test } from "@playwright/test";

test("discount request routes to Dana and comes back approved", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /lost its head/i })).toBeVisible();
  await page.getByTestId("chip-discount").click();
  await page.getByTestId("run-request").click();
  await expect(page.getByTestId("route-card")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("send-12").click();
  await expect(page.getByTestId("waiting-card")).toContainText("Dana", { timeout: 20_000 });

  await page.getByTestId("user-menu").click();
  await page.getByTestId("persona-dana").click();
  await expect(page.getByTestId("dana-card")).toBeVisible();
  await page.getByTestId("approve-discount").click();
  await expect(page.getByTestId("result-card")).toContainText("Approved: 12% / 2-yr", { timeout: 20_000 });
});

test("nav pages and the other scenarios are reachable", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("nav-plays").click();
  await expect(page.getByTestId("plays-page")).toContainText("Onboard a new hire");
  await page.getByTestId("nav-agents").click();
  await expect(page.getByTestId("agents-page")).toContainText("Deal Desk agent");
  await page.getByTestId("nav-setup").click();
  await expect(page.getByTestId("setup-page")).toContainText("Sign in with Okta");
  await page.getByTestId("nav-admin").click();
  await expect(page.getByTestId("insights-page")).toContainText("license savings");
  await page.getByTestId("nav-skins").click();
  await expect(page.getByTestId("skins-modal")).toContainText("Coming soon");
  await page.getByRole("button", { name: "Close" }).click();

  await page.goto("/");
  await page.getByRole("button", { name: "More" }).click();
  await page.getByTestId("chip-offboarding").click();
  await page.getByTestId("run-request").click();
  await expect(page.getByTestId("gate-card")).toContainText("Elena", { timeout: 20_000 });
});
