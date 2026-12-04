import { connection } from "next/server";

import { runLiveTurn } from "@/lib/live-agent";
import { runtimeInfo, runtimeMode } from "@/lib/models";
import { parseRole } from "@/lib/policy";
import { runScriptedTurn } from "@/lib/scripted";
import { openState, sealState } from "@/lib/token";
import { buildView } from "@/lib/view";

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as {
    role?: unknown;
    message?: unknown;
  } | null;
  const role = parseRole(body?.role);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!role || !message) {
    return Response.json({ ok: false, error: "Role and message are required." }, { status: 400 });
  }
  if (message.length > 2000) {
    return Response.json({ ok: false, error: "Message is too long." }, { status: 400 });
  }
  const token = request.headers.get("x-state-token");
  if (!token) {
    return Response.json({ ok: false, error: "Missing desk state. Reload the demo." }, { status: 400 });
  }
  let state;
  try {
    state = openState(token);
  } catch {
    return Response.json(
      { ok: false, error: "The desk state could not be read. Reset the demo and try again." },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  try {
    if (runtimeMode() === "scripted") {
      const turn = runScriptedTurn(state, role, message, now);
      return Response.json({
        ok: true,
        text: turn.text,
        trace: turn.trace,
        model: null,
        token: sealState(turn.state),
        view: buildView(turn.state, role, runtimeInfo()),
      });
    }
    const turn = await runLiveTurn(state, role, message);
    const info = runtimeInfo();
    return Response.json({
      ok: true,
      text: turn.text,
      trace: turn.trace,
      model: turn.model,
      swaps: turn.swaps,
      token: sealState(turn.state),
      view: buildView(turn.state, role, { ...info, model: turn.model }),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "The agent failed.";
    return Response.json({ ok: false, error: reason, token, view: buildView(state, role, runtimeInfo()) }, { status: 502 });
  }
}
