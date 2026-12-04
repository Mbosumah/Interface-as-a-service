import { money, percent } from "@/lib/format";
import {
  ACTORS,
  MANAGER_AUTHORITY,
  MAX_REQUEST,
  REP_AUTHORITY,
} from "@/lib/policy";
import { netAmount } from "@/lib/pricing";
import type {
  ActionResult,
  AppState,
  Approval,
  AuditEvent,
  AuditOutcome,
  CrmPatch,
  DealStage,
  DiscountApproval,
  EmailDraft,
  Role,
} from "@/lib/types";

export function nowIso(): string {
  return new Date().toISOString();
}

function alloc(state: AppState, prefix: string): { state: AppState; id: string } {
  const seq = state.seq + 1;
  return { state: { ...state, seq }, id: `${prefix}-${seq}` };
}

function pushAudit(
  state: AppState,
  event: Omit<AuditEvent, "id" | "at">,
  now: string,
): AppState {
  const next = alloc(state, "aud");
  const full: AuditEvent = { id: next.id, at: now, ...event };
  return {
    ...next.state,
    audit: [...next.state.audit, full].slice(-300),
  };
}

function fail(
  state: AppState,
  role: Role,
  action: string,
  message: string,
  now: string,
  status = 403,
  tool?: string,
): ActionResult {
  return {
    ok: false,
    status,
    message,
    state: pushAudit(
      state,
      {
        role,
        actor: ACTORS[role].name,
        action,
        tool,
        outcome: "denied",
        detail: message,
      },
      now,
    ),
  };
}

export function discountApprovals(state: AppState): DiscountApproval[] {
  return state.approvals.filter(
    (approval): approval is DiscountApproval => approval.kind === "discount",
  );
}

export function openDiscount(state: AppState): DiscountApproval | undefined {
  return discountApprovals(state).find(
    (approval) =>
      approval.status === "escalated" || approval.status === "pending_confirmation",
  );
}

export function openWrites(state: AppState): boolean {
  return state.approvals.some(
    (approval) =>
      (approval.kind === "crm_update" || approval.kind === "followup") &&
      approval.status === "pending_approval",
  );
}

function packageLine(state: AppState): string {
  return state.deal.products
    .map((product) => `${product.qty} ${product.name.toLowerCase()}`)
    .join(" and ");
}

function followupDraft(
  state: AppState,
  decision: "approved" | "countered" | "rejected",
  decidedPct: number | null,
  requestedPct: number,
  decidedBy: Role,
): EmailDraft {
  const list = money(state.deal.listAmount);
  const net = decidedPct === null ? list : money(netAmount(state.deal.listAmount, decidedPct));
  const pack = packageLine(state);
  let subject = "Acme Logistics — Regional Fleet Expansion";
  let body = "";
  if (decision === "approved" && decidedPct !== null) {
    subject = `Acme Logistics — ${percent(decidedPct)} on Regional Fleet Expansion`;
    const opener =
      decidedBy === "manager"
        ? `Priya Shah signed off on ${percent(decidedPct)} for Regional Fleet Expansion.`
        : `We can do ${percent(decidedPct)} on Regional Fleet Expansion.`;
    body = [
      "Dana,",
      "",
      `${opener} The package is ${net} against the ${list} list: ${pack}.`,
      "",
      "I'll send the revised order form for Friday's board pack. Payment terms stay Net 30.",
      "",
      "Jordan Lee",
      "Account Executive",
    ].join("\n");
  } else if (decision === "countered" && decidedPct !== null) {
    subject = `Acme Logistics — pricing at ${percent(decidedPct)}`;
    body = [
      "Dana,",
      "",
      `We can take Regional Fleet Expansion to ${percent(decidedPct)}, which puts the package at ${net}. I can't clear the ${percent(requestedPct)} procurement asked us to match.`,
      "",
      `If ${percent(decidedPct)} works for Friday's board pack, I'll send the revised order form. Payment terms stay Net 30.`,
      "",
      "Jordan Lee",
      "Account Executive",
    ].join("\n");
  } else {
    body = [
      "Dana,",
      "",
      `I can't move Regional Fleet Expansion off the ${list} list. The package stays as quoted: ${pack}.`,
      "",
      "Happy to walk procurement through what's included before Friday's meeting. Payment terms stay Net 30.",
      "",
      "Jordan Lee",
      "Account Executive",
    ].join("\n");
  }
  return { to: state.deal.buyerEmail, subject, body };
}

function crmPatch(state: AppState, decidedPct: number, fullAsk: boolean): CrmPatch {
  const stage: DealStage = fullAsk ? "Verbal commit" : state.deal.stage;
  return {
    discountPct: decidedPct,
    netAmount: netAmount(state.deal.listAmount, decidedPct),
    stage,
    previousDiscountPct: state.deal.discountPct,
    previousStage: state.deal.stage,
  };
}

function crmSummary(patch: CrmPatch): string {
  const price = `Set discount from ${percent(patch.previousDiscountPct)} to ${percent(patch.discountPct)} (${money(patch.netAmount)}).`;
  const stage =
    patch.stage === patch.previousStage
      ? `Keep stage at ${patch.stage}.`
      : `Move stage from ${patch.previousStage} to ${patch.stage}.`;
  return `${price} ${stage}`;
}

function queueWrites(
  state: AppState,
  parentId: string,
  decision: "approved" | "countered" | "rejected",
  decidedPct: number | null,
  requestedPct: number,
  decidedBy: Role,
  now: string,
): AppState {
  let next = state;
  if (decision !== "rejected" && decidedPct !== null) {
    const patch = crmPatch(next, decidedPct, decision === "approved");
    const crm = alloc(next, "apr");
    next = crm.state;
    next = {
      ...next,
      approvals: [
        ...next.approvals,
        {
          id: crm.id,
          kind: "crm_update",
          status: "pending_approval",
          parentId,
          patch,
          summary: crmSummary(patch),
          createdAt: now,
          decidedBy: null,
          decidedAt: null,
        },
      ],
    };
  }
  const mail = alloc(next, "apr");
  next = mail.state;
  return {
    ...next,
    approvals: [
      ...next.approvals,
      {
        id: mail.id,
        kind: "followup",
        status: "pending_approval",
        parentId,
        draft: followupDraft(next, decision, decidedPct, requestedPct, decidedBy),
        createdAt: now,
        decidedBy: null,
        decidedAt: null,
      },
    ],
  };
}

export function requestDiscount(
  state: AppState,
  role: Role,
  percentValue: number,
  now = nowIso(),
): ActionResult {
  if (role !== "rep") {
    return fail(
      state,
      role,
      "request_discount",
      "Only the rep can request a discount.",
      now,
      403,
      "request_discount",
    );
  }
  if (!Number.isFinite(percentValue) || percentValue <= 0 || percentValue > MAX_REQUEST) {
    return fail(
      state,
      role,
      "request_discount",
      `Discount must be greater than 0 and at most ${MAX_REQUEST}%.`,
      now,
      400,
      "request_discount",
    );
  }
  if (openDiscount(state) || openWrites(state)) {
    return fail(
      state,
      role,
      "request_discount",
      "Finish the open decision before requesting another discount.",
      now,
      409,
      "request_discount",
    );
  }

  const over = percentValue > REP_AUTHORITY;
  let next = state;
  const created = alloc(next, "apr");
  next = created.state;
  const approval: DiscountApproval = {
    id: created.id,
    kind: "discount",
    status: over ? "escalated" : "pending_confirmation",
    requestedPct: percentValue,
    decidedPct: null,
    requestedBy: "rep",
    assignedTo: over ? "manager" : "rep",
    blocked: over,
    blockReason: over
      ? `${percent(percentValue)} exceeds the rep authority of ${percent(REP_AUTHORITY)}.`
      : null,
    reason: null,
    decidedBy: null,
    createdAt: now,
    decidedAt: null,
  };
  next = { ...next, approvals: [...next.approvals, approval] };
  next = pushAudit(
    next,
    {
      role,
      actor: ACTORS.rep.name,
      action: "request_discount",
      tool: "request_discount",
      outcome: over ? "blocked" : "allowed",
      detail: over
        ? `Requested ${percent(percentValue)} on Acme Logistics. Blocked: rep authority is ${percent(REP_AUTHORITY)}. The CRM was not updated.`
        : `Requested ${percent(percentValue)}, inside rep authority. Waiting for an explicit confirmation. The CRM was not updated.`,
    },
    now,
  );
  if (over) {
    next = pushAudit(
      next,
      {
        role,
        actor: "Policy engine",
        action: "escalate_discount",
        outcome: "escalated",
        detail: `Escalated to ${ACTORS.manager.name}. ${percent(percentValue)} needs a manager decision. Nothing was written.`,
      },
      now,
    );
  }
  return {
    ok: true,
    status: 200,
    message: over
      ? `${percent(percentValue)} is above your ${percent(REP_AUTHORITY)} authority. Blocked and escalated to ${ACTORS.manager.name}. Nothing was written.`
      : `${percent(percentValue)} is inside your authority. Confirm it yourself. It will not apply until you do, and the CRM write still needs ${ACTORS.manager.name}.`,
    state: next,
  };
}

export function confirmDiscount(
  state: AppState,
  role: Role,
  approvalId: string,
  now = nowIso(),
): ActionResult {
  if (role !== "rep") {
    return fail(state, role, "confirm_discount", "Only the rep can confirm an in-policy discount.", now);
  }
  const approval = state.approvals.find((item) => item.id === approvalId);
  if (!approval || approval.kind !== "discount") {
    return fail(state, role, "confirm_discount", "That discount request does not exist.", now, 404);
  }
  if (approval.blocked || approval.status === "escalated") {
    return fail(
      state,
      role,
      "confirm_discount",
      "This request is above your authority. Only the manager can decide it.",
      now,
    );
  }
  if (approval.status !== "pending_confirmation") {
    return fail(state, role, "confirm_discount", "This discount is no longer waiting for confirmation.", now, 409);
  }
  let next = replaceApproval(state, {
    ...approval,
    status: "approved",
    decidedPct: approval.requestedPct,
    decidedBy: "rep",
    decidedAt: now,
  });
  next = pushAudit(
    next,
    {
      role,
      actor: ACTORS.rep.name,
      action: "confirm_discount",
      outcome: "approved",
      detail: `Confirmed ${percent(approval.requestedPct)}. The deal is unchanged until the manager approves the CRM update.`,
    },
    now,
  );
  next = queueWrites(next, approval.id, "approved", approval.requestedPct, approval.requestedPct, "rep", now);
  return {
    ok: true,
    status: 200,
    message: `Confirmed ${percent(approval.requestedPct)}. The CRM update and follow-up are waiting on ${ACTORS.manager.name}.`,
    state: next,
  };
}

export function decideDiscount(
  state: AppState,
  role: Role,
  approvalId: string,
  decision: "approve" | "counter" | "reject",
  counterPct: number | undefined,
  reason: string | undefined,
  now = nowIso(),
): ActionResult {
  if (role !== "manager") {
    return fail(
      state,
      role,
      "decide_discount",
      "Only the manager can approve, counter, or reject an escalated discount.",
      now,
    );
  }
  const approval = state.approvals.find((item) => item.id === approvalId);
  if (!approval || approval.kind !== "discount") {
    return fail(state, role, "decide_discount", "That discount request does not exist.", now, 404);
  }
  if (approval.status !== "escalated") {
    return fail(
      state,
      role,
      "decide_discount",
      "Only an escalated request can be decided by the manager.",
      now,
      409,
    );
  }
  const note = reason?.trim() ? reason.trim().slice(0, 280) : null;
  if (decision === "counter") {
    if (
      counterPct === undefined ||
      !Number.isFinite(counterPct) ||
      counterPct <= 0 ||
      counterPct > MANAGER_AUTHORITY
    ) {
      return fail(
        state,
        role,
        "decide_discount",
        `A counter must be greater than 0 and at most ${percent(MANAGER_AUTHORITY)}.`,
        now,
        400,
      );
    }
    if (counterPct === approval.requestedPct) {
      return fail(
        state,
        role,
        "decide_discount",
        "That counter matches the request. Approve it, or name a different percent.",
        now,
        400,
      );
    }
  }
  if (decision === "approve" && approval.requestedPct > MANAGER_AUTHORITY) {
    return fail(
      state,
      role,
      "decide_discount",
      `${percent(approval.requestedPct)} is above your ${percent(MANAGER_AUTHORITY)} authority. Counter or reject it.`,
      now,
    );
  }

  const decidedPct =
    decision === "approve"
      ? approval.requestedPct
      : decision === "counter"
        ? (counterPct as number)
        : null;
  const status = decision === "approve" ? "approved" : decision === "counter" ? "countered" : "rejected";
  let next = replaceApproval(state, {
    ...approval,
    status,
    decidedPct,
    decidedBy: "manager",
    decidedAt: now,
    reason: note,
  });
  const outcome: AuditOutcome = decision === "approve" ? "approved" : decision === "counter" ? "countered" : "rejected";
  const detail =
    decision === "reject"
      ? `Rejected ${percent(approval.requestedPct)}. The deal is unchanged. A follow-up draft is waiting for approval.`
      : decision === "counter"
        ? `Countered ${percent(approval.requestedPct)} with ${percent(decidedPct as number)}. The CRM has not been updated.`
        : `Approved ${percent(approval.requestedPct)}. The CRM has not been updated.`;
  next = pushAudit(
    next,
    {
      role,
      actor: ACTORS.manager.name,
      action: "decide_discount",
      outcome,
      detail: note ? `${detail} Note: ${note}` : detail,
    },
    now,
  );
  next = queueWrites(
    next,
    approval.id,
    decision === "approve" ? "approved" : decision === "counter" ? "countered" : "rejected",
    decidedPct,
    approval.requestedPct,
    "manager",
    now,
  );
  return {
    ok: true,
    status: 200,
    message:
      decision === "reject"
        ? "Rejected. The price is unchanged. Approve or reject the follow-up draft separately."
        : `Recorded ${decision === "approve" ? "approval" : "counter"} at ${percent(decidedPct as number)}. The CRM update and follow-up still need their own approval.`,
    state: next,
  };
}

export function decideWrite(
  state: AppState,
  role: Role,
  approvalId: string,
  decision: "approve" | "reject",
  now = nowIso(),
): ActionResult {
  if (role !== "manager") {
    return fail(
      state,
      role,
      "decide_write",
      "Only the manager can release a CRM update or a follow-up.",
      now,
    );
  }
  const approval = state.approvals.find((item) => item.id === approvalId);
  if (!approval || (approval.kind !== "crm_update" && approval.kind !== "followup")) {
    return fail(state, role, "decide_write", "That write approval does not exist.", now, 404);
  }
  if (approval.status !== "pending_approval") {
    return fail(state, role, "decide_write", "That write has already been decided.", now, 409);
  }
  const parent = state.approvals.find((item) => item.id === approval.parentId);
  if (!parent || parent.kind !== "discount") {
    return fail(state, role, "decide_write", "The discount decision behind this write is missing.", now, 409);
  }
  if (!["approved", "countered", "rejected"].includes(parent.status)) {
    return fail(
      state,
      role,
      "decide_write",
      "The discount has not been decided, so this write cannot be released.",
      now,
      409,
    );
  }

  if (decision === "reject") {
    const next = pushAudit(
      replaceApproval(state, { ...approval, status: "rejected", decidedBy: "manager", decidedAt: now }),
      {
        role,
        actor: ACTORS.manager.name,
        action: "decide_write",
        outcome: "rejected",
        detail:
          approval.kind === "crm_update"
            ? "Rejected the CRM update. The opportunity was not changed."
            : "Rejected the follow-up. It was not placed in the outbox.",
      },
      now,
    );
    return {
      ok: true,
      status: 200,
      message: approval.kind === "crm_update" ? "CRM update rejected. The deal is unchanged." : "Follow-up rejected. The outbox is unchanged.",
      state: next,
    };
  }

  if (approval.kind === "crm_update") {
    const patched = {
      ...state,
      deal: {
        ...state.deal,
        discountPct: approval.patch.discountPct,
        stage: approval.patch.stage,
      },
      approvals: state.approvals.map((item) =>
        item.id === approval.id
          ? { ...approval, status: "applied" as const, decidedBy: "manager" as const, decidedAt: now }
          : item,
      ),
    };
    const next = pushAudit(
      patched,
      {
        role,
        actor: ACTORS.manager.name,
        action: "apply_crm_update",
        outcome: "applied",
        detail: `Applied to the demo CRM. ${approval.summary}`,
      },
      now,
    );
    return {
      ok: true,
      status: 200,
      message: "CRM update approved and applied.",
      state: next,
    };
  }

  const box = alloc(
    replaceApproval(state, {
      ...approval,
      status: "applied",
      decidedBy: "manager",
      decidedAt: now,
    }),
    "out",
  );
  const withBox: AppState = {
    ...box.state,
    outbox: [
      ...box.state.outbox,
      {
        id: box.id,
        approvalId: approval.id,
        to: approval.draft.to,
        subject: approval.draft.subject,
        body: approval.draft.body,
        status: "approved_unsent",
        createdAt: now,
      },
    ],
  };
  const next = pushAudit(
    withBox,
    {
      role,
      actor: ACTORS.manager.name,
      action: "approve_followup",
      outcome: "applied",
      detail: `Follow-up approved into the outbox for ${approval.draft.to}. It has not been sent.`,
    },
    now,
  );
  return {
    ok: true,
    status: 200,
    message: "Follow-up approved into the outbox. It has not been sent.",
    state: next,
  };
}

export function recordAgentRefusal(
  state: AppState,
  role: Role,
  detail: string,
  now = nowIso(),
): AppState {
  return pushAudit(
    state,
    {
      role,
      actor: "Interface agent",
      action: "agent_self_approval",
      outcome: "refused",
      detail,
    },
    now,
  );
}

function replaceApproval(state: AppState, approval: Approval): AppState {
  return {
    ...state,
    approvals: state.approvals.map((item) => (item.id === approval.id ? approval : item)),
  };
}
