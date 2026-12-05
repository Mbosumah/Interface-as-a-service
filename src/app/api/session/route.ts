import { connection } from "next/server";

import { jsonDesk, loadSession } from "@/lib/session";

export async function GET(request: Request) {
  await connection();
  const loaded = loadSession(request, new URL(request.url).searchParams.get("reset") === "1");
  if ("error" in loaded) return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
  return jsonDesk(loaded.state, loaded.user);
}
