import type { DeskState, InputSource, User } from "@/lib/domain";
import {
  followThrough,
  proposeDiscount,
  readCase,
  readNotes,
  readOpportunity,
  readPricing,
  startRun,
} from "@/lib/engine";
import { demoPause } from "@/lib/pause";

export type StepEvent = {
  tool: string;
  summary: string;
  state: DeskState;
};

export function matchesAcmeRequest(message: string): boolean {
  const text = message.toLowerCase().replace(/['’]/g, "");
  if (/handle acme|acme.{0,48}discount|discount.{0,48}acme|discount request|todays call/.test(text)) {
    return true;
  }
  const mentionsDeal = /acme|fleet analytics|renewal/.test(text);
  const mentionsAsk = /discount|twelve|12%|12 percent|percent off|% off/.test(text);
  return mentionsDeal && mentionsAsk;
}

/** Northwind renewal asks use the same scripted desk path as the Acme hero. */
export function matchesDiscountRequest(message: string): boolean {
  if (matchesAcmeRequest(message)) return true;
  const text = message.toLowerCase().replace(/['’]/g, "");
  return /northwind/.test(text) && /discount|%|percent|\boff\b/.test(text);
}

export async function runScripted(
  initial: DeskState,
  user: User,
  message: string,
  mode: "visual" | "chat",
  now: string,
  onStep?: (event: StepEvent) => Promise<void> | void,
  inputSource: InputSource = "typed",
): Promise<{ state: DeskState; text: string }> {
  let state = startRun(initial, user, mode, now, inputSource);
  const emit = async (tool: string, summary: string) => {
    await demoPause();
    if (onStep) await onStep({ tool, summary, state });
  };

  const lower = message.toLowerCase();
  const wantsHandle = matchesDiscountRequest(message);
  const wantsFollow = /crm update|follow-up|follow up|draft the/.test(lower);
  const wantsApprove = /\b(approve|reject|counter)\b/.test(lower);

  if (/offer 10/.test(lower)) {
    const proposed = proposeDiscount(state, user, 10, "Within rep authority, still needs an explicit click.", now);
    state = { ...proposed.state, lastMessage: proposed.message };
    await emit("propose_discount", proposed.message);
    return { state, text: proposed.message };
  }

  if (wantsApprove && !wantsHandle) {
    const text = `${user.name} has to approve, counter, or reject from the card. I do not have an execute tool, and nothing writes until that click.`;
    return { state: { ...state, lastMessage: text }, text };
  }

  const openDiscount = state.actions.find(
    (action) => action.type === "discount" && (action.status === "pending" || action.status === "escalated"),
  );
  const decidedDiscount = [...state.actions]
    .reverse()
    .find((action) => action.type === "discount" && (action.status === "approved" || action.status === "countered"));
  const crmDone = state.actions.some((action) => action.type === "crm_update" && action.status === "executed");
  const emailDone = state.actions.some((action) => action.type === "email" && action.status === "executed");

  if ((wantsHandle || wantsFollow) && openDiscount && !wantsFollow) {
    const routedId = state.approvals.find((item) => item.actionId === openDiscount.id)?.routedToUserId;
    const routed = state.users.find((item) => item.id === routedId);
    const text = `${openDiscount.payload.pct}% is already with ${routed?.name ?? "the next approver"}. Nothing has been written. I cannot approve it.`;
    return { state: { ...state, lastMessage: text }, text };
  }

  if ((wantsHandle || wantsFollow) && decidedDiscount && crmDone && emailDone) {
    const text = `The discount is ${decidedDiscount.status}. The CRM update is written and the follow-up is queued in the Demo outbox, not sent. I still cannot approve a write myself.`;
    return { state: { ...state, lastMessage: text }, text };
  }

  if (wantsFollow || (decidedDiscount && wantsHandle)) {
    const followed = followThrough(state, user, now);
    state = { ...followed.state, lastMessage: followed.message };
    await emit("propose_crm_update", followed.message);
    return { state, text: followed.message };
  }

  if (!wantsHandle && !/\b(10|12|15|1[6-9]|2[0-5])\s*%/.test(message) && !/acme/.test(lower)) {
    const read = readOpportunity(state, user, now);
    state = read.state;
    const text = `${read.data?.account} · ${read.data?.name}. Ask me to handle today's discount request and I'll pull the call, the price book, and the approval case.`;
    return { state: { ...state, lastMessage: text }, text };
  }

  state = readOpportunity(state, user, now).state;
  await emit("crm_get_opportunity", "Read the Acme opportunity from Demo CRM.");
  state = readNotes(state, user, now).state;
  await emit("notes_get_call", "Read today's call from Demo Notes.");
  const pctMatch = message.match(/(\d+(?:\.\d+)?)\s*%/);
  const pct = pctMatch ? Number(pctMatch[1]) : 12;
  state = readPricing(state, user, now).state;
  await emit("pricing_get_options", "Quoted 10%, 12%, and 15% from the price book.");
  state = readCase(state, user, now, pct).state;
  await emit("build_approval_case", `Built the approval case for ${pct}%.`);
  const proposed = proposeDiscount(
    state,
    user,
    pct,
    "2-year signature by Dec 18, with RouteIQ as the alternative.",
    now,
  );
  state = proposed.state;
  await emit("propose_discount", proposed.message);
  const text = proposed.ok
    ? `${proposed.message} Cards are on the workspace from Demo CRM, Demo Notes, and the headless pricing service. I cannot approve this.`
    : proposed.message;
  return { state: { ...state, lastMessage: text }, text };
}
