import { connection } from "next/server";

import { decideDiscount } from "@/lib/engine";
import { jsonDesk, loadSession } from "@/lib/session";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  await connection();
  const loaded = loadSession(request);
  if ("error" in loaded) return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { counterPct?: number; reason?: string };
  const result = decideDiscount(loaded.state, loaded.user, id, "counter", body.counterPct, body.reason, new Date().toISOString());
  return jsonDesk(result.state, loaded.user, { message: result.message, error: result.ok ? undefined : result.message }, result.status);
}
