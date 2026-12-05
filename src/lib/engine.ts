import type {
  ActionStatus,
  ApprovalRequest,
  AuditEvent,
  Authority,
  DeskState,
  ProposedAction,
  Redacted,
  InputSource,
  Role,
  RunMetric,
  User,
} from "@/lib/domain";
import { FINANCE_ONLY } from "@/lib/domain";
import { bookFor, heroOpportunity, nextId, userById, userByRole } from "@/lib/store";
import { acvFor, marginFor, quote, tcvFor } from "@/lib/price";

export { quote, marginFor, acvFor, tcvFor };

export type EngineResult<T> = {
  ok: boolean;
  status: number;
  message: string;
  state: DeskState;
  data?: T;
};

const AUTHORITY_FOR: Record<Role, Authority> = {
  rep: "rep_limit_10",
  manager: "manager_limit_15",
  finance: "finance_limit_25",
};

export function authorityFor(role: Role): Authority {
  return AUTHORITY_FOR[role];
}

function fail(state: DeskState, status: number, message: string): EngineResult<never> {
  return { ok: false, status, message, state };
}

function currentInputSource(state: DeskState): InputSource {
  return [...state.metrics].reverse()[0]?.inputSource ?? "typed";
}

function audit(
  state: DeskState,
  event: Omit<AuditEvent, "id" | "timestamp" | "inputSource"> & { inputSource?: InputSource },
  now: string,
): DeskState {
  const created = nextId(state, "aud");
  return {
    ...created.state,
    audit: [
      ...created.state.audit,
      {
        ...event,
        inputSource: event.inputSource ?? currentInputSource(state),
        id: created.id,
        timestamp: now,
      },
    ].slice(-400),
  };
}

function touchMetric(
  state: DeskState,
  patch: Partial<RunMetric> & { bump?: keyof Pick<RunMetric, "approvals" | "escalations" | "rejections" | "edits"> },
): DeskState {
  const run = [...state.metrics].reverse()[0];
  if (!run) return state;
  const { bump, ...rest } = patch;
  const next = { ...run, ...rest };
  if (bump) next[bump] = run[bump] + 1;
  return {
    ...state,
    metrics: state.metrics.map((item) => (item.runId === run.runId ? next : item)),
  };
}

export function reveal(state: DeskState, card: string): DeskState {
  if (state.revealed.includes(card)) return state;
  return { ...state, revealed: [...state.revealed, card] };
}

export function startRun(
  state: DeskState,
  user: User,
  mode: "visual" | "chat",
  now: string,
  inputSource: InputSource = "typed",
): DeskState {
  if (state.metrics.some((item) => item.completedAt === null)) return state;
  const created = nextId(state, "run");
  const withRun: DeskState = {
    ...created.state,
    metrics: [
      ...created.state.metrics,
      {
        runId: created.id,
        mode,
        userId: user.id,
        startedAt: now,
        completedAt: null,
        edits: 0,
        approvals: 0,
        escalations: 0,
        rejections: 0,
        confidence: null,
        inputSource,
      },
    ],
  };
  return audit(
    withRun,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: "start",
      resource: `run:${created.id}`,
      before: null,
      after: { mode, inputSource },
      authority: authorityFor(user.role),
      onBehalfOf: null,
      inputSource,
    },
    now,
  );
}

function currentRunId(state: DeskState): string | null {
  return [...state.metrics].reverse()[0]?.runId ?? null;
}

export function noteTimeline(state: DeskState, tool: string, summary: string, now: string): DeskState {
  const runId = currentRunId(state) ?? "run-0";
  const created = nextId(state, "step");
  return {
    ...created.state,
    timeline: [
      ...created.state.timeline,
      { id: created.id, runId, tool, summary, timestamp: now },
    ],
  };
}

function routeDiscount(state: DeskState, pct: number): {
  status: ActionStatus;
  user: User;
  authority: Authority;
} {
  const rep = userByRole(state, "rep");
  const manager = userByRole(state, "manager");
  const finance = userByRole(state, "finance");
  if (pct <= rep.discountLimitPct) {
    return { status: "pending", user: rep, authority: authorityFor("rep") };
  }
  if (pct <= manager.discountLimitPct) {
    return { status: "escalated", user: manager, authority: authorityFor("rep") };
  }
  if (pct <= finance.discountLimitPct) {
    return { status: "escalated", user: finance, authority: authorityFor("rep") };
  }
  throw new Error(`OVER_LIMIT:${pct}`);
}

export function presentOpportunity(state: DeskState, user: User, opportunityId = "opp-acme") {
  const opportunity = state.opportunities.find((item) => item.id === opportunityId);
  if (!opportunity) return null;
  const book = bookFor(state, opportunity.productId);
  const account = state.accounts.find((item) => item.id === opportunity.accountId);
  const contacts = state.contacts.filter((item) => item.accountId === opportunity.accountId);
  const priced = quote(book, {
    seats: opportunity.seats,
    termMonths: opportunity.termMonths,
    discountPct: opportunity.discountPct,
    floorPct: opportunity.floorPct,
  });
  const owner = userById(state, opportunity.ownerId);
  const shared = {
    id: opportunity.id,
    name: opportunity.name,
    stage: opportunity.stage,
    seats: opportunity.seats,
    termMonths: opportunity.termMonths,
    closeDate: opportunity.closeDate,
    competitor: opportunity.competitor,
    nextStep: opportunity.nextStep,
    discountPct: opportunity.discountPct,
    amountACV: priced.acv,
    listACV: priced.listACV,
    tcv: priced.tcv,
    listPerSeatYear: priced.listPerSeatYear,
    account: account?.name ?? "",
    owner: owner?.name ?? "",
    contacts: contacts.map((contact) => ({
      name: contact.name,
      title: contact.title,
      role: contact.role,
      email: contact.email,
    })),
    source: { adapterId: "demo-crm", displayName: "Demo CRM", simulated: true },
  };
  if (user.role !== "finance") {
    return {
      ...shared,
      costPerSeat: FINANCE_ONLY,
      marginPct: FINANCE_ONLY,
      floorPct: FINANCE_ONLY,
      floorACV: FINANCE_ONLY,
      floorTCV: FINANCE_ONLY,
      redactedFields: ["costPerSeat", "marginPct", "floorPct", "floorACV", "floorTCV"],
    };
  }
  return {
    ...shared,
    costPerSeat: priced.costPerSeatYear,
    marginPct: priced.marginPct,
    floorPct: priced.floorPct,
    floorACV: priced.floorACV,
    floorTCV: priced.floorTCV,
    redactedFields: [] as string[],
  };
}

export function pricingOptions(state: DeskState, user: User, discounts = [10, 12, 15]) {
  const opportunity = heroOpportunity(state);
  const book = bookFor(state, opportunity.productId);
  const rows = discounts.map((discountPct) => {
    const priced = quote(book, {
      seats: opportunity.seats,
      termMonths: opportunity.termMonths,
      discountPct,
      floorPct: opportunity.floorPct,
    });
    const visible = {
      discountPct,
      acv: priced.acv,
      tcv: priced.tcv,
      approver:
        discountPct <= 10 ? "Rep" : discountPct <= 15 ? "Manager" : "Finance",
    };
    if (user.role !== "finance") {
      return {
        ...visible,
        marginPct: FINANCE_ONLY as number | Redacted,
        floorACV: FINANCE_ONLY as number | Redacted,
        floorTCV: FINANCE_ONLY as number | Redacted,
      };
    }
    return {
      ...visible,
      marginPct: priced.marginPct,
      floorACV: priced.floorACV,
      floorTCV: priced.floorTCV,
    };
  });
  return {
    rows,
    source: {
      adapterId: "pricing-svc",
      displayName: "Pricing service (headless, demo)",
      simulated: true,
    },
    redactedFields: user.role === "finance" ? [] : ["marginPct", "floorACV", "floorTCV"],
  };
}

export function buildCase(state: DeskState, user: User, requestedPct = 12) {
  const rep = userByRole(state, "rep");
  const manager = userByRole(state, "manager");
  const finance = userByRole(state, "finance");
  const priced = pricingOptions(state, user, [requestedPct])?.rows[0];
  const route =
    requestedPct <= rep.discountLimitPct
      ? `${rep.name}, inside the ${rep.discountLimitPct}% rep limit`
      : requestedPct <= manager.discountLimitPct
        ? `${manager.name}. It is over ${rep.name}'s ${rep.discountLimitPct}% limit and inside the ${manager.discountLimitPct}% manager limit`
        : `${finance.name}. It is above the ${manager.discountLimitPct}% manager limit`;
  return {
    summary: `Tom Becker asked for ${requestedPct}% off Fleet Analytics in exchange for signing the 2-year term by Dec 18.`,
    rationale: `The ask is tied to a 24-month commitment, with RouteIQ as the alternative. Route it to ${route}.`,
    risk: "A discount below list resets the reference price on this account. Margin and the floor price stay with Finance.",
    recommendation: `Do not write anything yet. ${requestedPct}% is ${formatMoney(priced?.acv ?? 0)} ACV and ${formatMoney(priced?.tcv ?? 0)} TCV. ${rep.name} can still offer 10% within authority.`,
    source: { adapterId: "deal-desk", displayName: "Deal desk", simulated: true },
  };
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function readOpportunity(state: DeskState, user: User, now: string): EngineResult<ReturnType<typeof presentOpportunity>> {
  const data = presentOpportunity(state, user);
  let next = reveal(state, "deal");
  next = noteTimeline(next, "crm_get_opportunity", `Read ${data?.name ?? "opportunity"} from Demo CRM.`, now);
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: "read",
      resource: "opportunity:opp-acme",
      before: null,
      after: null,
      authority: authorityFor(user.role),
      onBehalfOf: null,
    },
    now,
  );
  return { ok: true, status: 200, message: "Read Demo CRM.", state: next, data };
}

export function readNotes(state: DeskState, user: User, now: string) {
  const note = state.callNotes.find((item) => item.opportunityId === "opp-acme");
  let next = reveal(state, "notes");
  next = noteTimeline(next, "notes_get_call", "Read today's Acme call from Demo Notes.", now);
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: "read",
      resource: "call-note:note-acme",
      before: null,
      after: null,
      authority: authorityFor(user.role),
      onBehalfOf: null,
    },
    now,
  );
  return {
    ok: true,
    status: 200,
    message: "Read Demo Notes.",
    state: next,
    data: {
      ...note,
      source: { adapterId: "demo-notes", displayName: "Demo Notes", simulated: true },
    },
  };
}

export function readPricing(state: DeskState, user: User, now: string) {
  const data = pricingOptions(state, user);
  let next = reveal(state, "pricing");
  next = noteTimeline(next, "pricing_get_options", "Quoted 10%, 12%, and 15% from the price book.", now);
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: "read",
      resource: "pricing:opp-acme",
      before: null,
      after: null,
      authority: authorityFor(user.role),
      onBehalfOf: null,
    },
    now,
  );
  return { ok: true, status: 200, message: "Quoted the price book.", state: next, data };
}

export function readCase(state: DeskState, user: User, now: string, requestedPct = 12) {
  const data = buildCase(state, user, requestedPct);
  let next = reveal(state, "case");
  next = noteTimeline(next, "build_approval_case", `Built the approval case for the ${requestedPct}% ask.`, now);
  return { ok: true, status: 200, message: "Built the case.", state: next, data };
}

export function proposeDiscount(
  state: DeskState,
  user: User,
  pct: number,
  rationale: string,
  now: string,
): EngineResult<ProposedAction> {
  if (user.role !== "rep") {
    return fail(state, 403, "Only the rep can request a discount.");
  }
  if (!Number.isFinite(pct) || pct <= 0 || pct > 25) {
    return fail(state, 400, "Discount must be greater than 0 and at most 25%.");
  }
  const open = state.actions.find(
    (action) =>
      action.type === "discount" &&
      (action.status === "pending" || action.status === "escalated"),
  );
  if (open) return fail(state, 409, "A discount request is already open.");
  let routed: ReturnType<typeof routeDiscount>;
  try {
    routed = routeDiscount(state, pct);
  } catch {
    return fail(state, 400, "That discount is above every authority, including Finance at 25%.");
  }
  const opportunity = heroOpportunity(state);
  const book = bookFor(state, opportunity.productId);
  const beforeAcv = acvFor(book.listPerSeatYear, opportunity.seats, opportunity.discountPct);
  const afterAcv = acvFor(book.listPerSeatYear, opportunity.seats, pct);
  let next = state;
  const actionId = nextId(next, "act");
  next = actionId.state;
  const approvalId = nextId(next, "apr");
  next = approvalId.state;
  const action: ProposedAction = {
    id: actionId.id,
    runId: currentRunId(next),
    type: "discount",
    payload: {
      pct,
      rationale,
      acv: afterAcv,
      tcv: tcvFor(afterAcv, opportunity.termMonths),
    },
    before: { discountPct: opportunity.discountPct, amountACV: beforeAcv, stage: opportunity.stage },
    proposerId: user.id,
    status: routed.status,
    requiredRole: routed.user.role,
    opportunityId: opportunity.id,
    parentActionId: null,
  };
  const approval: ApprovalRequest = {
    id: approvalId.id,
    actionId: action.id,
    requestedPct: pct,
    routedToUserId: routed.user.id,
    decision: "pending",
    counterPct: null,
    reason: rationale || null,
  };
  next = {
    ...next,
    actions: [...next.actions, action],
    approvals: [...next.approvals, approval],
  };
  next = reveal(next, "discount");
  const escalated = routed.status === "escalated";
  next = noteTimeline(
    next,
    "propose_discount",
    escalated
      ? `12% is over the rep limit. Approval request routed to ${routed.user.name}.`
      : `${pct}% is within authority and waiting for an explicit approval.`,
    now,
  );
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: escalated ? "escalate" : "propose",
      resource: "pricing:opp-acme",
      before: action.before,
      after: { discountPct: pct, status: routed.status, amountACV: afterAcv },
      authority: authorityFor("rep"),
      onBehalfOf: null,
    },
    now,
  );
  if (escalated) next = touchMetric(next, { bump: "escalations" });
  const message = escalated
    ? `Over your ${user.discountLimitPct}% limit. Sent to ${routed.user.name} for approval.`
    : `${pct}% is within your authority. It still needs your explicit approval. Nothing was written.`;
  return { ok: true, status: 200, message, state: next, data: action };
}

function decidedPct(approval: ApprovalRequest, action: ProposedAction): number {
  if (approval.decision === "countered" && approval.counterPct != null) return approval.counterPct;
  return Number(action.payload.pct);
}

export function decideDiscount(
  state: DeskState,
  user: User,
  actionId: string,
  decision: "approve" | "counter" | "reject",
  counterPct: number | undefined,
  reason: string | undefined,
  now: string,
): EngineResult<ProposedAction> {
  const action = state.actions.find((item) => item.id === actionId);
  const approval = state.approvals.find((item) => item.actionId === actionId);
  if (!action || action.type !== "discount" || !approval) {
    return fail(state, 404, "That discount request does not exist.");
  }
  if (approval.decision !== "pending") {
    return fail(state, 409, "That discount request is already decided.");
  }
  if (user.id !== approval.routedToUserId) {
    return fail(state, 403, `${user.name} cannot decide a request routed to someone else.`);
  }
  const requested = approval.requestedPct;
  if (decision === "reject" && !reason?.trim()) {
    return fail(state, 400, "Reject requires a reason.");
  }
  if (decision === "approve" && requested > user.discountLimitPct) {
    return fail(state, 403, `${requested}% is above your ${user.discountLimitPct}% authority.`);
  }
  if (decision === "counter") {
    if (
      counterPct === undefined ||
      !Number.isFinite(counterPct) ||
      counterPct <= 0 ||
      counterPct > user.discountLimitPct
    ) {
      return fail(state, 400, `Counter must be greater than 0 and at most ${user.discountLimitPct}%.`);
    }
  }
  const finalPct = decision === "counter" ? (counterPct as number) : decision === "approve" ? requested : requested;
  const status: ActionStatus = decision === "approve" ? "approved" : decision === "counter" ? "countered" : "rejected";
  let next: DeskState = {
    ...state,
    actions: state.actions.map((item) => (item.id === action.id ? { ...item, status } : item)),
    approvals: state.approvals.map((item) =>
      item.id === approval.id
        ? {
            ...item,
            decision: status === "approved" ? "approved" : status === "countered" ? "countered" : "rejected",
            counterPct: decision === "counter" ? (counterPct as number) : null,
            reason: reason?.trim() || item.reason,
          }
        : item,
    ),
  };
  const opportunity = heroOpportunity(next);
  const book = bookFor(next, opportunity.productId);
  const afterAcv =
    decision === "reject" ? acvFor(book.listPerSeatYear, opportunity.seats, opportunity.discountPct) : acvFor(book.listPerSeatYear, opportunity.seats, finalPct);
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: decision,
      resource: `action:${action.id}`,
      before: action.before,
      after:
        decision === "reject"
          ? { status: "rejected", discountPct: opportunity.discountPct }
          : { status, discountPct: finalPct, amountACV: afterAcv },
      authority: authorityFor(user.role),
      onBehalfOf: action.proposerId,
    },
    now,
  );
  next = touchMetric(next, { bump: decision === "reject" ? "rejections" : "approvals" });
  next = noteTimeline(
    next,
    `discount_${decision}`,
    decision === "reject"
      ? `${user.name} rejected ${requested}%.`
      : decision === "counter"
        ? `${user.name} countered at ${finalPct}%. The CRM is unchanged.`
        : `${user.name} approved ${finalPct}%. The CRM is unchanged.`,
    now,
  );
  const updated = next.actions.find((item) => item.id === action.id)!;
  return {
    ok: true,
    status: 200,
    message:
      decision === "reject"
        ? "Rejected. Nothing was written."
        : `Recorded ${decision} at ${finalPct}%. Nothing was written to Demo CRM or the outbox.`,
    state: next,
    data: updated,
  };
}

function approvedDiscount(state: DeskState): { action: ProposedAction; approval: ApprovalRequest } | null {
  const action = [...state.actions]
    .reverse()
    .find((item) => item.type === "discount" && (item.status === "approved" || item.status === "countered"));
  if (!action) return null;
  const approval = state.approvals.find((item) => item.actionId === action.id);
  if (!approval) return null;
  return { action, approval };
}

export function proposeCrmUpdate(state: DeskState, user: User, now: string): EngineResult<ProposedAction> {
  if (user.role === "finance") return fail(state, 403, "Finance cannot propose a CRM update.");
  const decision = approvedDiscount(state);
  if (!decision) return fail(state, 409, "There is no approved discount to write.");
  if (state.actions.some((item) => item.type === "crm_update" && item.status !== "rejected")) {
    return fail(state, 409, "A CRM update is already proposed.");
  }
  const opportunity = heroOpportunity(state);
  const book = bookFor(state, opportunity.productId);
  const pct = decidedPct(decision.approval, decision.action);
  const nextAcv = acvFor(book.listPerSeatYear, opportunity.seats, pct);
  let next = state;
  const created = nextId(next, "act");
  next = created.state;
  const action: ProposedAction = {
    id: created.id,
    runId: currentRunId(next),
    type: "crm_update",
    payload: {
      amountACV: nextAcv,
      tcv: tcvFor(nextAcv, opportunity.termMonths),
      stage: "Commit",
      termMonths: opportunity.termMonths,
      nextStep: "Send the order form and collect the Dec 11 security questionnaire",
      discountPct: pct,
    },
    before: {
      amountACV: acvFor(book.listPerSeatYear, opportunity.seats, opportunity.discountPct),
      stage: opportunity.stage,
      termMonths: opportunity.termMonths,
      nextStep: opportunity.nextStep,
    },
    proposerId: user.id,
    status: "pending",
    requiredRole: "rep",
    opportunityId: opportunity.id,
    parentActionId: decision.action.id,
  };
  next = { ...next, actions: [...next.actions, action] };
  next = reveal(next, "crm");
  next = noteTimeline(next, "propose_crm_update", "Proposed a Demo CRM field diff. It is not written.", now);
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: "propose",
      resource: "opportunity:opp-acme",
      before: action.before,
      after: action.payload,
      authority: authorityFor(userById(state, decision.approval.routedToUserId)?.role ?? "manager"),
      onBehalfOf: decision.approval.routedToUserId,
    },
    now,
  );
  return { ok: true, status: 200, message: "CRM update is waiting for approval.", state: next, data: action };
}

export function proposeEmail(state: DeskState, user: User, now: string): EngineResult<ProposedAction> {
  if (user.role !== "rep") return fail(state, 403, "Only the rep can propose an email.");
  const decision = approvedDiscount(state);
  if (!decision) return fail(state, 409, "There is no approved discount to confirm.");
  if (state.actions.some((item) => item.type === "email" && item.status !== "rejected")) {
    return fail(state, 409, "A follow-up is already proposed.");
  }
  const opportunity = heroOpportunity(state);
  const book = bookFor(state, opportunity.productId);
  const pct = decidedPct(decision.approval, decision.action);
  const acv = acvFor(book.listPerSeatYear, opportunity.seats, pct);
  const tcv = tcvFor(acv, opportunity.termMonths);
  const tom = state.contacts.find((item) => item.id === "contact-tom");
  const manager = userById(state, decision.approval.routedToUserId);
  const body = [
    "Tom,",
    "",
    `We can do ${pct}% on the Fleet Analytics renewal. That is ${formatMoney(acv)} ACV and ${formatMoney(tcv)} over the ${opportunity.termMonths / 12}-year term, for ${opportunity.seats} seats.`,
    "",
    "The security questionnaire is still due Dec 11, and I'll bring the order form to our Dec 16 meeting. Signature target remains Dec 18.",
    "",
    "Sam Rivera",
    "Account Executive",
  ].join("\n");
  let next = state;
  const created = nextId(next, "act");
  next = created.state;
  const action: ProposedAction = {
    id: created.id,
    runId: currentRunId(next),
    type: "email",
    payload: {
      to: tom?.email ?? "",
      toName: tom?.name ?? "Tom Becker",
      subject: "Acme Logistics — Fleet Analytics renewal terms",
      body,
      discountPct: pct,
    },
    before: {},
    proposerId: user.id,
    status: "pending",
    requiredRole: "rep",
    opportunityId: opportunity.id,
    parentActionId: decision.action.id,
  };
  next = { ...next, actions: [...next.actions, action] };
  next = reveal(next, "email");
  next = noteTimeline(next, "propose_email", `Drafted a follow-up to ${tom?.name}. It is not queued.`, now);
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: "propose",
      resource: "outbox:draft",
      before: null,
      after: { to: action.payload.to, subject: action.payload.subject },
      authority: authorityFor(manager?.role ?? "manager"),
      onBehalfOf: manager?.id ?? null,
    },
    now,
  );
  return { ok: true, status: 200, message: "Follow-up draft is waiting for your approval.", state: next, data: action };
}

export function executeAction(
  state: DeskState,
  user: User,
  actionId: string,
  edits: { subject?: string; body?: string; nextStep?: string } | undefined,
  now: string,
): EngineResult<{ receipt: string }> {
  const action = state.actions.find((item) => item.id === actionId);
  if (!action) return fail(state, 404, "That proposal does not exist.");
  if (action.status === "executed") return fail(state, 409, "That proposal was already executed.");
  if (action.type === "discount") {
    return fail(state, 400, "Discount decisions use approve, counter, or reject. They do not execute a write.");
  }
  if (action.status !== "pending") return fail(state, 409, "That proposal is not waiting for approval.");
  const decision = approvedDiscount(state);
  if (!decision) return fail(state, 409, "The discount has not been approved.");

  if (action.type === "crm_update") {
    if (user.role === "finance") {
      return fail(state, 403, "Finance cannot write the CRM.");
    }
    const nextStep = edits?.nextStep?.trim() || String(action.payload.nextStep ?? "");
    const changed = Boolean(edits?.nextStep?.trim() && edits.nextStep.trim() !== action.payload.nextStep);
    const opportunity = heroOpportunity(state);
    let next: DeskState = {
      ...state,
      opportunities: state.opportunities.map((item) =>
        item.id === opportunity.id
          ? {
              ...item,
              stage: String(action.payload.stage),
              termMonths: Number(action.payload.termMonths),
              nextStep,
              discountPct: Number(action.payload.discountPct),
            }
          : item,
      ),
      actions: state.actions.map((item) =>
        item.id === action.id ? { ...item, status: "executed", payload: { ...item.payload, nextStep } } : item,
      ),
    };
    const manager = userById(state, decision.approval.routedToUserId);
    next = audit(
      next,
      {
        actor: user.name,
        actorId: user.id,
        role: user.role,
        action: "execute",
        resource: "opportunity:opp-acme",
        before: action.before,
        after: { ...action.payload, nextStep },
        authority: authorityFor(manager?.role ?? "manager"),
        onBehalfOf: manager?.id ?? null,
      },
      now,
    );
    next = touchMetric(next, { bump: "approvals" });
    if (changed) next = touchMetric(next, { bump: "edits" });
    next = maybeComplete(next, now);
    const kind = manager?.role === "finance" ? "finance" : "manager";
    const receipt = `Written to Demo CRM · approved by ${user.name} under ${kind} approval by ${manager?.name ?? "the approver"}`;
    return { ok: true, status: 200, message: receipt, state: next, data: { receipt } };
  }

  if (user.role !== "rep") {
    return fail(state, 403, "Only the rep can approve their own outbox draft. This message will not be sent.");
  }
  const subject = edits?.subject?.trim() || String(action.payload.subject ?? "");
  const body = edits?.body?.trim() || String(action.payload.body ?? "");
  const changed =
    Boolean(edits?.subject && edits.subject !== action.payload.subject) ||
    Boolean(edits?.body && edits.body !== action.payload.body);
  let next = state;
  const queued = nextId(next, "mail");
  next = queued.state;
  next = {
    ...next,
    outbox: [
      ...next.outbox,
      {
        id: queued.id,
        to: String(action.payload.to ?? ""),
        subject,
        body,
        approvedBy: user.id,
        queuedAt: now,
        status: "not_sent",
      },
    ],
    actions: next.actions.map((item) =>
      item.id === action.id ? { ...item, status: "executed", payload: { ...item.payload, subject, body } } : item,
    ),
  };
  const manager = userById(state, decision.approval.routedToUserId);
  next = audit(
    next,
    {
      actor: user.name,
      actorId: user.id,
      role: user.role,
      action: "execute",
      resource: "outbox",
      before: null,
      after: { to: action.payload.to, subject, status: "not_sent" },
      authority: authorityFor(manager?.role ?? "manager"),
      onBehalfOf: manager?.id ?? null,
    },
    now,
  );
  next = touchMetric(next, { bump: "approvals" });
  if (changed) next = touchMetric(next, { bump: "edits" });
  next = maybeComplete(next, now);
  return {
    ok: true,
    status: 200,
    message: "Queued in Demo outbox (not sent).",
    state: next,
    data: { receipt: "Queued in Demo outbox (not sent)." },
  };
}

function maybeComplete(state: DeskState, now: string): DeskState {
  const crm = state.actions.some((item) => item.type === "crm_update" && item.status === "executed");
  const email = state.actions.some((item) => item.type === "email" && item.status === "executed");
  if (!crm || !email) return state;
  return touchMetric(state, { completedAt: now });
}

export function visibleAudit(state: DeskState, user: User): AuditEvent[] {
  if (user.role === "finance") return state.audit;
  if (user.role === "manager") {
    const team = new Set(state.users.filter((item) => item.managerId === user.id || item.id === user.id).map((item) => item.id));
    return state.audit.filter((event) => team.has(event.actorId) || event.onBehalfOf === user.id);
  }
  return state.audit.filter((event) => event.actorId === user.id);
}

export function visibleOutbox(state: DeskState, user: User) {
  if (user.role === "finance") return [];
  return state.outbox;
}

export function rateConfidence(state: DeskState, rating: number): DeskState {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return state;
  const run = [...state.metrics].reverse()[0];
  if (!run) return state;
  return {
    ...state,
    metrics: state.metrics.map((item) => (item.runId === run.runId ? { ...item, confidence: rating } : item)),
  };
}

export function followThrough(state: DeskState, user: User, now: string): EngineResult<{ crm?: string; email?: string }> {
  const crm = proposeCrmUpdate(state, user, now);
  const email = proposeEmail(crm.state, user, now);
  return {
    ok: email.ok || crm.ok,
    status: email.ok || crm.ok ? 200 : email.status,
    message: [crm.message, email.message].filter(Boolean).join(" "),
    state: email.state,
    data: { crm: crm.data?.id, email: email.data?.id },
  };
}

export const PERMISSION_ROWS: { resource: string; rep: string; manager: string; finance: string }[] = [
  { resource: "Demo CRM: opportunity, contacts", rep: "Read, Propose", manager: "Read, Propose, Write", finance: "Read" },
  { resource: "Demo CRM: margin, cost, floor", rep: "Hidden", manager: "Hidden", finance: "Read" },
  { resource: "Call notes (Demo Notes)", rep: "Read", manager: "Read", finance: "Read" },
  { resource: "Pricing service: quote options", rep: "Read, Propose ≤10%", manager: "Read, Write ≤15%", finance: "Read, Write ≤25%" },
  { resource: "Discount approval", rep: "Request only", manager: "Approve / Counter / Reject ≤15%", finance: "Approve / Counter / Reject >15%" },
  { resource: "Demo outbox (email)", rep: "Propose, Write own", manager: "Read", finance: "—" },
  { resource: "Audit log", rep: "Read own", manager: "Read team", finance: "Read all" },
];

export function toolsForRole(role: Role): string[] {
  const reads = ["crm_get_opportunity", "notes_get_call", "pricing_get_options", "build_approval_case"];
  if (role === "rep") {
    return [...reads, "propose_discount", "propose_crm_update", "propose_email", "revise_proposal"];
  }
  if (role === "manager") return [...reads, "propose_crm_update"];
  return reads;
}
