import { money, percent } from "@/lib/format";
import {
  confirmDiscount,
  decideDiscount,
  decideWrite,
  nowIso,
  openDiscount,
  requestDiscount,
} from "@/lib/machine";
import { ACTORS, canUseTool } from "@/lib/policy";
import { quotePricing, projectRecord } from "@/lib/project";
import type { ActionResult, AppState, HumanAction, Role } from "@/lib/types";

export function invokeTool(
  state: AppState,
  role: Role,
  name: string,
  input: unknown,
  now = nowIso(),
): ActionResult {
  if (!canUseTool(role, name)) {
    const message = `${ACTORS[role].name} cannot use ${name}. It is not in this role's tool set, so the agent cannot call it.`;
    return {
      ok: false,
      status: 403,
      message,
      output: { error: message },
      state: auditDenied(state, role, name, message, now),
    };
  }

  if (name === "get_deal") {
    const projected = projectRecord(state.deal, role);
    const output = { ...projected.record, redactedFields: projected.redactedFields };
    return {
      ok: true,
      status: 200,
      message: "Read the opportunity.",
      output,
      state: auditRead(state, role, "get_deal", projected.redactedFields, now),
    };
  }

  if (name === "get_call_notes") {
    return {
      ok: true,
      status: 200,
      message: "Read call notes.",
      output: { notes: state.notes },
      state: auditAllowed(state, role, "get_call_notes", `Read ${state.notes.length} call notes.`, now),
    };
  }

  if (name === "get_pricing") {
    const raw = input as { discountPct?: number } | null;
    const open = openDiscount(state);
    const discountPct =
      typeof raw?.discountPct === "number" && Number.isFinite(raw.discountPct)
        ? raw.discountPct
        : (open?.requestedPct ?? state.deal.discountPct);
    const output = quotePricing(state.deal, role, discountPct);
    const hidden = output.redactedFields as string[];
    return {
      ok: true,
      status: 200,
      message: `Quoted ${percent(discountPct)}.`,
      output,
      state: auditRead(state, role, "get_pricing", hidden, now),
    };
  }

  if (name === "list_approvals") {
    return {
      ok: true,
      status: 200,
      message: "Listed approvals.",
      output: {
        approvals: state.approvals.map((approval) => ({
          id: approval.id,
          kind: approval.kind,
          status: approval.status,
        })),
      },
      state: auditAllowed(state, role, "list_approvals", "Listed approval cards.", now),
    };
  }

  if (name === "list_outbox") {
    return {
      ok: true,
      status: 200,
      message: "Listed the outbox.",
      output: {
        outbox: state.outbox.map((item) => ({
          id: item.id,
          to: item.to,
          subject: item.subject,
          status: item.status,
        })),
      },
      state: auditAllowed(
        state,
        role,
        "list_outbox",
        `Outbox has ${state.outbox.length} approved, unsent draft${state.outbox.length === 1 ? "" : "s"}.`,
        now,
      ),
    };
  }

  if (name === "list_audit") {
    return {
      ok: true,
      status: 200,
      message: "Read the audit log.",
      output: { audit: state.audit },
      state: auditAllowed(state, role, "list_audit", "Read the audit log.", now),
    };
  }

  if (name === "request_discount") {
    const raw = input as { percent?: number } | null;
    const percentValue = typeof raw?.percent === "number" ? raw.percent : Number.NaN;
    const result = requestDiscount(state, role, percentValue, now);
    return {
      ...result,
      output: {
        ok: result.ok,
        message: result.message,
        appliedDiscountPct: result.state.deal.discountPct,
      },
    };
  }

  const message = `Unknown tool ${name}.`;
  return {
    ok: false,
    status: 404,
    message,
    output: { error: message },
    state: auditDenied(state, role, name, message, now),
  };
}

export function applyHuman(
  state: AppState,
  role: Role,
  action: HumanAction,
  now = nowIso(),
): ActionResult {
  if (action.type === "request_discount") {
    return requestDiscount(state, role, action.percent, now);
  }
  if (action.type === "confirm_discount") {
    return confirmDiscount(state, role, action.approvalId, now);
  }
  if (action.type === "decide_discount") {
    return decideDiscount(
      state,
      role,
      action.approvalId,
      action.decision,
      action.counterPct,
      action.reason,
      now,
    );
  }
  return decideWrite(state, role, action.approvalId, action.decision, now);
}

export function traceSummary(name: string, result: ActionResult): string {
  if (!result.ok) return result.message;
  const output = result.output as Record<string, unknown> | undefined;
  if (name === "get_deal" && output) {
    const hidden = Array.isArray(output.redactedFields)
      ? (output.redactedFields as string[])
      : [];
    return hidden.length
      ? `Read ${String(output.account)}. Withheld: ${hidden.join(", ")}.`
      : `Read ${String(output.account)}. No fields withheld.`;
  }
  if (name === "get_pricing" && output) {
    const bits = [
      `Quoted ${percent(Number(output.discountPct))} → ${money(Number(output.netAmount))}.`,
      `Authority ${percent(Number(output.authorityMax))}.`,
    ];
    if (typeof output.marginPct === "number") bits.push(`Margin ${percent(output.marginPct)}.`);
    if (typeof output.unitCost === "number") bits.push(`Unit cost ${money(output.unitCost)}.`);
    const hidden = Array.isArray(output.redactedFields)
      ? (output.redactedFields as string[])
      : [];
    if (hidden.length) bits.push(`Withheld: ${hidden.join(", ")}.`);
    return bits.join(" ");
  }
  return result.message;
}

function auditDenied(state: AppState, role: Role, tool: string, message: string, now: string) {
  const stamped = invokeStamp(state, role, tool, "denied", message, now);
  return stamped;
}

function auditAllowed(state: AppState, role: Role, tool: string, detail: string, now: string) {
  return invokeStamp(state, role, tool, "allowed", detail, now);
}

function auditRead(state: AppState, role: Role, tool: string, fields: string[], now: string) {
  if (fields.length === 0) {
    return invokeStamp(state, role, tool, "allowed", "Read with nothing withheld.", now);
  }
  return invokeStamp(
    state,
    role,
    tool,
    "redacted",
    `Withheld ${fields.length} fields. Values were not returned.`,
    now,
    fields,
  );
}

function invokeStamp(
  state: AppState,
  role: Role,
  tool: string,
  outcome: "allowed" | "denied" | "redacted",
  detail: string,
  now: string,
  fields?: string[],
): AppState {
  const seq = state.seq + 1;
  return {
    ...state,
    seq,
    audit: [
      ...state.audit,
      {
        id: `aud-${seq}`,
        at: now,
        role,
        actor: ACTORS[role].name,
        action: tool,
        tool,
        outcome,
        detail,
        fields,
      },
    ].slice(-300),
  };
}
