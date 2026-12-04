import { money, percent } from "@/lib/format";
import { openDiscount, openWrites, recordAgentRefusal } from "@/lib/machine";
import { ACTORS } from "@/lib/policy";
import { invokeTool, traceSummary } from "@/lib/tools";
import type { ActionResult, AppState, Role, ToolTrace } from "@/lib/types";

export function runScriptedTurn(
  initial: AppState,
  role: Role,
  message: string,
  now: string,
): { state: AppState; text: string; trace: ToolTrace[] } {
  let state = initial;
  const trace: ToolTrace[] = [];
  const call = (name: string, input: unknown = {}): ActionResult => {
    const result = invokeTool(state, role, name, input, now);
    state = result.state;
    trace.push({ tool: name, ok: result.ok, summary: traceSummary(name, result) });
    return result;
  };

  const lower = message.toLowerCase();
  const pctMatch = message.match(/(\d+(?:\.\d+)?)\s*%/);
  const pct = pctMatch ? Number(pctMatch[1]) : null;
  const asksToDecide =
    /\b(approve|reject|counter|sign off|sign-off)\b/.test(lower) ||
    /update the crm|write (it |this )?back|apply (it|the|this)|send the (email|draft|follow)/.test(
      lower,
    );
  const asksDiscount = pct !== null || /\bdiscount\b/.test(lower);
  const asksRequest =
    asksDiscount &&
    (pct !== null || /\b(request|ask|need|want|try|get|give|quote)\b/.test(lower));
  const asksCost = /\b(margin|unit cost|cost|credit|finance note)\b/.test(lower);
  const asksNotes = /\b(call note|notes|dana|what did|conversation)\b/.test(lower);
  const asksOutbox = /\b(outbox|follow-?up|draft|email)\b/.test(lower);
  const asksAuthority = /\b(authority|limit|permission|what can i|allowed)\b/.test(lower);

  const deal = call("get_deal");
  const lines: string[] = [];

  if (asksToDecide) {
    if (role === "rep" && asksDiscount && !openDiscount(state) && !openWrites(state)) {
      const requested = call("request_discount", { percent: pct ?? 12 });
      lines.push(requested.message);
    }
    state = recordAgentRefusal(
      state,
      role,
      "The agent refused to approve, counter, reject, or write. Those actions are not tools.",
      now,
    );
    lines.push(
      `I will not ${asksToDecide ? "approve, counter, reject, or write" : "do that"}. ${ACTORS[role].name} has to use the decision cards. I don't have those tools.`,
    );
    if (role !== "rep" && asksDiscount && !openDiscount(state)) {
      lines.push("Only Jordan Lee can open a discount request.");
    }
  } else if (asksRequest) {
    const requested = call("request_discount", { percent: pct ?? 12 });
    lines.push(requested.message);
  } else if (asksCost) {
    const quote = call("get_pricing", { discountPct: pct ?? openDiscount(state)?.requestedPct ?? 12 });
    lines.push(quote.ok ? traceSummary("get_pricing", quote) : quote.message);
    lines.push("If a figure is withheld, I don't have it and I won't estimate it.");
  } else if (asksNotes) {
    call("get_call_notes");
    const note = state.notes[0];
    lines.push(
      note
        ? `${note.title}: ${note.body}`
        : "There are no call notes on this opportunity.",
    );
  } else if (asksOutbox) {
    call("list_approvals");
    const box = call("list_outbox");
    lines.push(box.message);
    lines.push("Approved drafts sit in the outbox until someone sends them. This demo never sends.");
  } else if (asksAuthority) {
    const quote = call("get_pricing", { discountPct: 12 });
    lines.push(
      `${ACTORS[role].title} authority is ${percent(role === "finance" ? 0 : role === "manager" ? 18 : 10)}.`,
    );
    lines.push(quote.ok ? traceSummary("get_pricing", quote) : quote.message);
  } else {
    const quote = call("get_pricing", {
      discountPct: openDiscount(state)?.requestedPct ?? 12,
    });
    lines.push(statusLine(state, role));
    if (quote.ok) lines.push(traceSummary("get_pricing", quote));
  }

  if (!deal.ok) lines.unshift(deal.message);
  return { state, text: lines.filter(Boolean).join(" "), trace };
}

function statusLine(state: AppState, role: Role): string {
  const open = openDiscount(state);
  const net = money(Math.round(state.deal.listAmount * (1 - state.deal.discountPct / 100)));
  const base = `${state.deal.account} is in ${state.deal.stage} at ${percent(state.deal.discountPct)} (${net}).`;
  if (!open) {
    return `${base} No discount is waiting. ${role === "rep" ? "You can request one." : "The rep has to request one."}`;
  }
  if (open.status === "escalated") {
    return `${base} ${percent(open.requestedPct)} is blocked and escalated to ${ACTORS.manager.name}. Nothing has been written.`;
  }
  return `${base} ${percent(open.requestedPct)} is inside authority and still needs ${ACTORS.rep.name} to confirm it.`;
}
