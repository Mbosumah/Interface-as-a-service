import { connection } from "next/server";

import { runtimeInfo } from "@/lib/models";
import { parseRole } from "@/lib/policy";
import { freshState, openState, sealState } from "@/lib/token";
import { buildView } from "@/lib/view";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  const role = parseRole(url.searchParams.get("role"));
  if (!role) {
    return Response.json({ ok: false, error: "Role must be rep, manager, or finance." }, { status: 400 });
  }
  const reset = url.searchParams.get("reset") === "1";
  const token = request.headers.get("x-state-token");
  if (!reset && token) {
    try {
      const state = openState(token);
      return Response.json({ ok: true, token: sealState(state), view: buildView(state, role, runtimeInfo()) });
    } catch {
      return Response.json(
        { ok: false, error: "The desk state could not be read. Reset the demo and try again." },
        { status: 400 },
      );
    }
  }
  const state = freshState();
  return Response.json({ ok: true, token: sealState(state), view: buildView(state, role, runtimeInfo()) });
}
