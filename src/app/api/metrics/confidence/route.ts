import { connection } from "next/server";

import { rateConfidence } from "@/lib/engine";
import { jsonDesk, loadSession } from "@/lib/session";

export async function POST(request: Request) {
  await connection();
  const loaded = loadSession(request);
  if ("error" in loaded) return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
  const body = (await request.json().catch(() => ({}))) as { rating?: number };
  const state = rateConfidence(loaded.state, Number(body.rating));
  return jsonDesk(state, loaded.user, { message: "Confidence recorded." });
}
