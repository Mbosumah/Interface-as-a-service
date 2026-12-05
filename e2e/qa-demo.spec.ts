import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    class FakeSpeech {
      continuous = false;
      interimResults = false;
      lang = "en-US";
      onresult: ((event: { results: { length: number; 0: { isFinal: boolean; 0: { transcript: string } } } }) => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        window.setTimeout(() => {
          this.onresult?.({
            results: {
              length: 1,
              0: { isFinal: true, 0: { transcript: "Handle Acme's discount request from today's call" } },
            },
          });
        }, 40);
      }
      stop() {
        this.onend?.();
      }
    }
    const host = window as unknown as { SpeechRecognition: typeof FakeSpeech; webkitSpeechRecognition: typeof FakeSpeech };
    host.SpeechRecognition = FakeSpeech;
    host.webkitSpeechRecognition = FakeSpeech;
  });
});

async function reset(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByTestId("reset-demo").click();
  await expect(page.getByTestId("role-user-sam")).toBeVisible();
}

test("readme demo: voice, counter at 11%, finance, receipts, chat, metrics", async ({ page }) => {
  await reset(page);
  const mic = page.getByTestId("voice-command");
  await page.getByTestId("command").fill("");
  await mic.dispatchEvent("pointerdown");
  await expect(mic).toHaveAttribute("data-listening", "true");
  await expect(page.getByTestId("command")).toHaveValue(/discount request/i);
  await mic.dispatchEvent("pointerdown");
  await expect(page.getByTestId("card-discount")).toContainText("Dana Cole");
  await expect(page.getByTestId("card-deal")).toContainText("$120,000");
  await expect(page.getByTestId("card-deal")).toContainText("$240,000");
  await expect(page.getByTestId("card-pricing")).toContainText("$105,600");
  await expect(page.getByTestId("card-pricing")).toContainText("$211,200");
  await expect(page.getByTestId("input-source")).toHaveText("Voice");
  await expect(page.getByTestId("agent-notice")).toContainText("Over your 10% limit");
  await page.screenshot({ path: "/opt/cursor/artifacts/rep-blocked.png", fullPage: true });

  await page.getByTestId("role-user-dana").click();
  await expect(page.getByTestId("approve-discount")).toHaveText("Approve 12%");
  await expect(page.getByTestId("counter-discount")).toHaveText("Counter at 11%");
  await expect(page.getByTestId("lock-margin")).toContainText("Finance only");
  await page.screenshot({ path: "/opt/cursor/artifacts/manager-approval.png", fullPage: true });
  await page.getByTestId("counter-discount").click();
  await expect(page.getByTestId("agent-notice")).toContainText("11%");

  await page.getByTestId("role-user-lee").click();
  await expect(page.getByTestId("lock-cost")).toContainText("$330");
  await expect(page.getByTestId("lock-floor")).toContainText("$102,000");
  await expect(page.getByTestId("card-pricing")).toContainText("37.5%");
  await page.screenshot({ path: "/opt/cursor/artifacts/finance-view.png", fullPage: true });

  await page.getByTestId("role-user-sam").click();
  await expect(page.getByTestId("card-crm")).toContainText("$106,800");
  await page.getByTestId("approve-crm").click();
  await expect(page.getByTestId("card-crm")).toContainText("Written to Demo CRM");
  await expect(page.getByTestId("card-crm")).toContainText("Dana Cole");
  await page.getByTestId("approve-email").click();
  await expect(page.getByTestId("card-email")).toContainText("not sent");
  await page.getByTestId("card-crm").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/opt/cursor/artifacts/receipts.png", fullPage: true });

  await page.getByTestId("mode-chat").click();
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("chat-pane")).toContainText("Demo outbox");
  await page.screenshot({ path: "/opt/cursor/artifacts/chat-mode.png" });

  await page.getByRole("link", { name: "Metrics" }).click();
  await expect(page.getByRole("heading", { name: "Chat vs. Visual" })).toBeVisible();
  await expect(page.getByRole("table")).toContainText("Voice");
  await page.screenshot({ path: "/opt/cursor/artifacts/metrics.png", fullPage: true });
});

test("Dana can approve 12% outright", async ({ page }) => {
  await reset(page);
  await page.getByTestId("suggested-prompt").click();
  await expect(page.getByTestId("card-discount")).toContainText("Dana Cole");
  await page.getByTestId("role-user-dana").click();
  await page.getByTestId("approve-discount").click();
  await expect(page.getByTestId("agent-notice")).toContainText("12%");
  await expect(page.getByTestId("agent-notice")).toContainText("Nothing was written");
});

test("17% routes to Lee Park", async ({ page }) => {
  await reset(page);
  await page.getByTestId("command").fill("Request 17% off the Acme renewal");
  await page.getByTestId("run-prompt").click();
  await expect(page.getByTestId("card-discount")).toContainText("Lee Park");
  await expect(page.getByTestId("card-discount")).toContainText("17%");
  await page.getByTestId("role-user-dana").click();
  await expect(page.getByTestId("approve-discount")).toHaveCount(0);
  await page.getByTestId("role-user-lee").click();
  await expect(page.getByTestId("approve-discount")).toHaveText("Approve 17%");
});
