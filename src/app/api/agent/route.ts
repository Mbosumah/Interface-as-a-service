import { createUIMessageStream, createUIMessageStreamResponse } from "ai";
import { connection } from "next/server";

import { runLive } from "@/lib/live-run";
import { runtimeMode } from "@/lib/models";
import { presentDesk } from "@/lib/present";
import { runScripted } from "@/lib/scripted-run";
import { jsonDesk, loadSession } from "@/lib/session";
import { sealState } from "@/lib/token";

export async function POST(request: Request) {
  await connection();
  const loaded = loadSession(request);
  if ("error" in loaded) return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
  const body = (await request.json().catch(() => ({}))) as {
    prompt?: string;
    mode?: "visual" | "chat";
    channel?: "workspace" | "chat" | "json";
    messages?: { role: string; parts?: { type: string; text?: string }[]; content?: string }[];
    inputSource?: "voice" | "typed";
  };
  const last = [...(body.messages ?? [])].reverse().find((message) => message.role === "user");
  const fromParts = last?.parts?.find((part) => part.type === "text")?.text;
  const message = (body.prompt || fromParts || (typeof last?.content === "string" ? last.content : "")).trim();
  if (!message) return Response.json({ ok: false, error: "A prompt is required." }, { status: 400 });
  const mode = body.mode === "chat" || body.channel === "chat" ? "chat" : "visual";
  const inputSource = body.inputSource === "voice" ? "voice" : "typed";
  const now = new Date().toISOString();

  const run = async () => {
    if (runtimeMode() === "live") return runLive(loaded.state, loaded.user, message, mode, now, inputSource);
    return runScripted(loaded.state, loaded.user, message, mode, now, undefined, inputSource);
  };

  if (body.channel === "workspace") {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const result =
            runtimeMode() === "live"
              ? await runLive(loaded.state, loaded.user, message, mode, now, inputSource)
              : await runScripted(
                  loaded.state,
                  loaded.user,
                  message,
                  mode,
                  now,
                  async (step) => {
                    controller.enqueue(
                      encoder.encode(
                        `${JSON.stringify({
                          type: "step",
                          tool: step.tool,
                          summary: step.summary,
                          token: sealState(step.state),
                          view: presentDesk(step.state, loaded.user),
                        })}\n`,
                      ),
                    );
                  },
                  inputSource,
                );
          controller.enqueue(
            encoder.encode(
              `${JSON.stringify({
                type: "done",
                text: result.text,
                token: sealState(result.state),
                view: presentDesk(result.state, loaded.user),
              })}\n`,
            ),
          );
          controller.close();
        } catch (error) {
          const reason = error instanceof Error ? error.message : "The agent failed.";
          controller.enqueue(encoder.encode(`${JSON.stringify({ type: "error", error: reason })}\n`));
          controller.close();
        }
      },
    });
    return new Response(stream, { headers: { "content-type": "application/x-ndjson" } });
  }

  if (body.channel === "json") {
    try {
      const result = await run();
      return jsonDesk(result.state, loaded.user, { text: result.text });
    } catch (error) {
      const reason = error instanceof Error ? error.message : "The agent failed.";
      return jsonDesk(loaded.state, loaded.user, { error: reason }, 502);
    }
  }

  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      const result = await run();
      writer.write({ type: "start" });
      writer.write({ type: "text-start", id: "reply" });
      writer.write({ type: "text-delta", id: "reply", delta: result.text });
      writer.write({ type: "text-end", id: "reply" });
      writer.write({ type: "data-desk", id: "desk", data: { token: sealState(result.state) } });
      writer.write({ type: "finish", finishReason: "stop" });
    },
  });
  return createUIMessageStreamResponse({ stream });
}
