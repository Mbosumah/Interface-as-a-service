import { connection } from "next/server";

import { runtimeInfo } from "@/lib/models";
import { parseRole } from "@/lib/policy";
import { openState, sealState } from "@/lib/token";
import { applyHuman } from "@/lib/tools";
import type { HumanAction } from "@/lib/types";
import { buildView } from "@/lib/view";

function isAction(value: unknown): value is HumanAction {
  if (!value || typeof value !== "object") return false;
  const action = value as { type?: string };
  return (
    action.type === "request_discount" ||
    action.type === "confirm_discount" ||
    action.type === "decide_discount" ||
    action.type === "decide_write"
  );
}

export async function POST(request: Request) {
  await connection();
  const body = (await request.json().catch(() => null)) as {
    role?: unknown;
    action?: unknown;
  } | null;
  const role = parseRole(body?.role);
  if (!role || !isAction(body?.action)) {
    return Response.json({ ok: false, error: "Role and action are required." }, { status: 400 });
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
  const result = applyHuman(state, role, body.action);
  const view = buildView(result.state, role, runtimeInfo());
  return Response.json(
    {
      ok: result.ok,
      message: result.message,
      error: result.ok ? undefined : result.message,
      token: sealState(result.state),
      view,
    },
    { status: result.ok ? 200 : result.status },
  );
}
