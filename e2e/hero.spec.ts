import { expect, test } from "@playwright/test";

test("scripted hero flow succeeds five times", async ({ page }) => {
  for (let run = 1; run <= 5; run += 1) {
    await page.goto("/");
    await page.getByTestId("reset-demo").click();
    await expect(page.getByTestId("role-user-sam")).toBeVisible();
    await page.getByTestId("suggested-prompt").click();
    await expect(page.getByTestId("card-discount")).toContainText("Dana Cole");
    await expect(page.getByTestId("lock-margin")).toContainText("Finance only");
    await expect(page.getByTestId("lock-cost")).toContainText("Finance only");
    await expect(page.getByTestId("card-pricing")).toContainText("$105,600");
    await expect(page.getByTestId("card-pricing")).toContainText("$211,200");

    await page.getByTestId("role-user-dana").click();
    await page.getByTestId("approve-discount").click();
    await expect(page.getByTestId("agent-notice")).toContainText("Nothing was written");

    await page.getByTestId("role-user-lee").click();
    await expect(page.getByTestId("lock-cost")).toContainText("$330");
    await expect(page.getByTestId("lock-floor")).toContainText("$102,000");

    await page.getByTestId("role-user-sam").click();
    await expect(page.getByTestId("card-crm")).toBeVisible();
    await page.getByTestId("approve-crm").click();
    await expect(page.getByTestId("card-crm")).toContainText("Written to Demo CRM");
    await page.getByTestId("approve-email").click();
    await expect(page.getByTestId("card-email")).toContainText("not sent");
    await page.getByTestId("open-record").click();
    await expect(page.getByTestId("outbox-not-sent")).toContainText("Not sent");
    await expect(page.getByTestId("record-drawer")).toContainText("Commit");
  }
});

test("voice button shows a listening state", async ({ page }) => {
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
              0: { isFinal: false, 0: { transcript: "Handle Acme's discount request from today's call" } },
            },
          });
        }, 30);
      }
      stop() {
        this.onend?.();
      }
    }
    const host = window as unknown as { SpeechRecognition: typeof FakeSpeech; webkitSpeechRecognition: typeof FakeSpeech };
    host.SpeechRecognition = FakeSpeech;
    host.webkitSpeechRecognition = FakeSpeech;
  });
  await page.goto("/");
  await page.getByTestId("reset-demo").click();
  await page.getByTestId("voice-command").dispatchEvent("pointerdown");
  await expect(page.getByTestId("voice-command")).toHaveAttribute("data-listening", "true");
  await expect(page.getByTestId("command")).toHaveValue(/Acme/i);
  await page.screenshot({ path: "/opt/cursor/artifacts/voice-listening.png", fullPage: false });
});

test("chat mode uses the same agent route", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("reset-demo").click();
  await page.getByTestId("mode-chat").click();
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("chat-pane")).toContainText("Dana Cole");
  await expect(page.getByTestId("card-discount")).toHaveCount(0);
});
