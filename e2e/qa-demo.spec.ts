import { expect, test } from "@playwright/test";

test("voice button shows a listening state", async ({ page }) => {
  await page.addInitScript(() => {
    class FakeSpeech {
      continuous = false;
      interimResults = false;
      lang = "en-US";
      onresult: ((event: { results: { length: number; [index: number]: { 0: { transcript: string } } } }) => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        window.setTimeout(() => {
          this.onresult?.({
            results: { length: 1, 0: { 0: { transcript: "Request 15% off the Northwind renewal and route it for approval" } } },
          });
        }, 30);
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    }
    const host = window as unknown as { SpeechRecognition: typeof FakeSpeech; webkitSpeechRecognition: typeof FakeSpeech };
    host.SpeechRecognition = FakeSpeech;
    host.webkitSpeechRecognition = FakeSpeech;
  });
  await page.goto("/");
  await page.getByTestId("voice-command").click();
  await expect(page.getByTestId("voice-command")).toHaveAttribute("data-listening", "true");
  await expect(page.getByTestId("command")).toHaveValue(/Northwind/i);
});
