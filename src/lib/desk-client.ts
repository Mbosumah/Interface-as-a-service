const TOKEN_KEY = "iaas.desk.token";

export type DeskAction = {
  id: string;
  type: string;
  status: string;
  payload: { pct?: number };
  approval: { decision: string; requestedPct: number; routedToUserId: string } | null;
};

export type DeskPayload = {
  ok: boolean;
  token?: string;
  error?: string;
  message?: string;
  text?: string;
  view?: { actions: DeskAction[]; lastMessage?: string };
};

let epoch = 0;

export function invalidateDeskEpoch() {
  epoch += 1;
}

function remember(data: DeskPayload, at: number) {
  if (at !== epoch || !data.token || typeof window === "undefined") return;
  sessionStorage.setItem(TOKEN_KEY, data.token);
}

async function call(url: string, userId: string, at: number, init?: RequestInit): Promise<DeskPayload> {
  const headers = new Headers(init?.headers);
  headers.set("x-demo-user", userId);
  if (typeof window !== "undefined") {
    const existing = sessionStorage.getItem(TOKEN_KEY);
    if (existing) headers.set("x-state-token", existing);
  }
  if (init?.body) headers.set("content-type", "application/json");
  const response = await fetch(url, { ...init, headers });
  const data = (await response.json()) as DeskPayload;
  remember(data, at);
  const failed = !response.ok || data.ok === false;
  return {
    ...data,
    ok: !failed && !data.error,
    error: data.error || (failed ? data.message || data.text || "The desk could not save that step." : undefined),
  };
}

export function loadDesk() {
  return call("/api/session", "user-sam", epoch);
}

export function resetDesk() {
  return call("/api/session?reset=1", "user-sam", epoch);
}

export function proposeNorthwind(pct: number) {
  const prompt = `Request ${pct}% off the Northwind renewal and route it for approval`;
  return call("/api/agent", "user-sam", epoch, {
    method: "POST",
    body: JSON.stringify({ prompt, channel: "json", mode: "visual", inputSource: "typed" }),
  });
}

export function approveDiscount(id: string) {
  return call(`/api/actions/${id}/approve`, "user-dana", epoch, {
    method: "POST",
    body: "{}",
  });
}

export function counterDiscount(id: string, counterPct: number) {
  return call(`/api/actions/${id}/counter`, "user-dana", epoch, {
    method: "POST",
    body: JSON.stringify({ counterPct, reason: "Countered the Northwind renewal." }),
  });
}

export function rejectDiscount(id: string) {
  return call(`/api/actions/${id}/reject`, "user-dana", epoch, {
    method: "POST",
    body: JSON.stringify({ reason: "Declined the Northwind renewal terms." }),
  });
}

export function openDiscount(view: DeskPayload["view"]) {
  return [...(view?.actions ?? [])].reverse().find((action) => action.type === "discount");
}
