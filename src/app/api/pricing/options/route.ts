import { connection } from "next/server";

import { pricingOptions } from "@/lib/engine";
import { loadSession } from "@/lib/session";

export async function GET(request: Request) {
  await connection();
  const loaded = loadSession(request);
  if ("error" in loaded) return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
  const discounts = new URL(request.url).searchParams.get("discounts");
  const parsed = discounts
    ? discounts.split(",").map((item) => Number(item)).filter((item) => Number.isFinite(item))
    : [10, 12, 15];
  return Response.json({
    ok: true,
    ...pricingOptions(loaded.state, loaded.user, parsed),
  });
}
