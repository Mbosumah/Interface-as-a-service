import { connection } from "next/server";

import { jsonDesk, loadSession } from "@/lib/session";

export async function POST(request: Request) {
  await connection();
  const loaded = loadSession(request, true);
  if ("error" in loaded) return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
  return jsonDesk(loaded.state, loaded.user, { message: "Demo reset." });
}
