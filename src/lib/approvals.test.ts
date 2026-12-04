import { describe, expect, it } from "vitest";

import {
  confirmDiscount,
  decideDiscount,
  decideWrite,
  requestDiscount,
} from "@/lib/machine";
import { createSeed } from "@/lib/seed";
import { applyHuman } from "@/lib/tools";
import type { AppState, FollowupApproval } from "@/lib/types";

const NOW = "2026-12-04T12:00:00.000Z";

function discountId(state: AppState): string {
  const approval = state.approvals.find((item) => item.kind === "discount");
  if (!approval) throw new Error("missing discount");
  return approval.id;
}

function followup(state: AppState): FollowupApproval {
  const approval = state.approvals.find((item) => item.kind === "followup");
  if (!approval || approval.kind !== "followup") throw new Error("missing followup");
  return approval;
}

describe("approval state machine", () => {
  it("blocks 12% for the rep, escalates, and writes nothing", () => {
    const result = requestDiscount(createSeed(), "rep", 12, NOW);
    expect(result.ok).toBe(true);
    expect(result.state.deal.discountPct).toBe(0);
    expect(result.state.deal.stage).toBe("Negotiation");
    expect(result.state.outbox).toHaveLength(0);
    const approval = result.state.approvals[0];
    expect(approval).toMatchObject({
      kind: "discount",
      status: "escalated",
      blocked: true,
      requestedPct: 12,
      assignedTo: "manager",
    });
    expect(result.state.audit.map((event) => event.outcome)).toEqual(["blocked", "escalated"]);
    expect(result.state.approvals.some((item) => item.kind === "crm_update")).toBe(false);
  });

  it("does not let the rep confirm an escalated request", () => {
    const opened = requestDiscount(createSeed(), "rep", 12, NOW);
    const confirmed = confirmDiscount(opened.state, "rep", discountId(opened.state), NOW);
    expect(confirmed.ok).toBe(false);
    expect(confirmed.state.deal.discountPct).toBe(0);
    expect(confirmed.state.approvals[0]).toMatchObject({ status: "escalated" });
  });

  it("runs approve through separate human gates and never sends the email", () => {
    const opened = requestDiscount(createSeed(), "rep", 12, NOW);
    const decided = decideDiscount(opened.state, "manager", discountId(opened.state), "approve", undefined, "Board pack", NOW);
    expect(decided.ok).toBe(true);
    expect(decided.state.deal.discountPct).toBe(0);
    expect(decided.state.outbox).toHaveLength(0);
    const crm = decided.state.approvals.find((item) => item.kind === "crm_update");
    const mail = followup(decided.state);
    expect(crm).toMatchObject({ status: "pending_approval" });
    expect(mail.status).toBe("pending_approval");
    expect(mail.draft.body.toLowerCase()).not.toContain("margin");
    expect(mail.draft.body.toLowerCase()).not.toContain("cost");
    expect(mail.draft.body).not.toContain("210");
    expect(mail.draft.body).toContain("$422,400");

    const applied = decideWrite(decided.state, "manager", crm!.id, "approve", NOW);
    expect(applied.state.deal.discountPct).toBe(12);
    expect(applied.state.deal.stage).toBe("Verbal commit");
    expect(applied.state.outbox).toHaveLength(0);

    const filed = decideWrite(applied.state, "manager", mail.id, "approve", NOW);
    expect(filed.state.outbox).toHaveLength(1);
    expect(filed.state.outbox[0].status).toBe("approved_unsent");
    expect(filed.state.outbox[0].body).toContain("Priya Shah signed off");

    const again = decideWrite(filed.state, "manager", crm!.id, "approve", NOW);
    expect(again.ok).toBe(false);
    expect(again.state.deal.discountPct).toBe(12);
    expect(again.state.outbox).toHaveLength(1);
  });

  it("counters at 10% without applying until the CRM card is approved", () => {
    const opened = requestDiscount(createSeed(), "rep", 12, NOW);
    const countered = decideDiscount(
      opened.state,
      "manager",
      discountId(opened.state),
      "counter",
      10,
      undefined,
      NOW,
    );
    expect(countered.state.deal.discountPct).toBe(0);
    const crm = countered.state.approvals.find((item) => item.kind === "crm_update");
    expect(crm).toMatchObject({
      kind: "crm_update",
      status: "pending_approval",
    });
    if (crm?.kind === "crm_update") {
      expect(crm.patch.discountPct).toBe(10);
      expect(crm.patch.stage).toBe("Negotiation");
      expect(crm.patch.netAmount).toBe(432000);
    }
    const mail = followup(countered.state);
    expect(mail.draft.body).toContain("10%");
    expect(mail.draft.body).toContain("$432,000");
    expect(mail.draft.body.toLowerCase()).not.toContain("margin");
    expect(mail.draft.subject).toContain("10%");
  });

  it("rejects without a CRM write and still requires follow-up approval", () => {
    const opened = requestDiscount(createSeed(), "rep", 12, NOW);
    const rejected = decideDiscount(
      opened.state,
      "manager",
      discountId(opened.state),
      "reject",
      undefined,
      undefined,
      NOW,
    );
    expect(rejected.state.deal.discountPct).toBe(0);
    expect(rejected.state.approvals.some((item) => item.kind === "crm_update")).toBe(false);
    const mail = followup(rejected.state);
    expect(mail.status).toBe("pending_approval");
    const filed = decideWrite(rejected.state, "manager", mail.id, "approve", NOW);
    expect(filed.state.outbox).toHaveLength(1);
    expect(filed.state.deal.discountPct).toBe(0);
  });

  it("refuses a counter above the manager's authority and leaves the request escalated", () => {
    const opened = requestDiscount(createSeed(), "rep", 12, NOW);
    const tooHigh = decideDiscount(
      opened.state,
      "manager",
      discountId(opened.state),
      "counter",
      19,
      undefined,
      NOW,
    );
    expect(tooHigh.ok).toBe(false);
    expect(tooHigh.state.approvals[0]).toMatchObject({ status: "escalated" });
    expect(tooHigh.state.approvals).toHaveLength(1);
  });

  it("does not let finance or the rep decide an escalation", () => {
    const opened = requestDiscount(createSeed(), "rep", 12, NOW);
    const id = discountId(opened.state);
    const asRep = decideDiscount(opened.state, "rep", id, "approve", undefined, undefined, NOW);
    const asFinance = applyHuman(
      opened.state,
      "finance",
      { type: "decide_discount", approvalId: id, decision: "approve" },
      NOW,
    );
    expect(asRep.ok).toBe(false);
    expect(asFinance.ok).toBe(false);
    expect(asFinance.state.deal.discountPct).toBe(0);
    expect(asFinance.state.audit.at(-1)?.outcome).toBe("denied");
  });

  it("keeps an in-policy discount unapplied until the rep confirms and the manager releases the write", () => {
    const opened = requestDiscount(createSeed(), "rep", 8, NOW);
    expect(opened.state.approvals[0]).toMatchObject({
      status: "pending_confirmation",
      blocked: false,
    });
    expect(opened.state.deal.discountPct).toBe(0);
    const confirmed = confirmDiscount(opened.state, "rep", discountId(opened.state), NOW);
    expect(confirmed.state.deal.discountPct).toBe(0);
    const crm = confirmed.state.approvals.find((item) => item.kind === "crm_update");
    expect(crm?.status).toBe("pending_approval");
    const repWrite = decideWrite(confirmed.state, "rep", crm!.id, "approve", NOW);
    expect(repWrite.ok).toBe(false);
    expect(repWrite.state.deal.discountPct).toBe(0);
    const applied = decideWrite(confirmed.state, "manager", crm!.id, "approve", NOW);
    expect(applied.state.deal.discountPct).toBe(8);
    expect(applied.state.deal.stage).toBe("Verbal commit");
  });

  it("rejects a second discount while a write is still waiting", () => {
    const opened = requestDiscount(createSeed(), "rep", 12, NOW);
    const decided = decideDiscount(
      opened.state,
      "manager",
      discountId(opened.state),
      "approve",
      undefined,
      undefined,
      NOW,
    );
    const again = requestDiscount(decided.state, "rep", 5, NOW);
    expect(again.ok).toBe(false);
    expect(again.status).toBe(409);
  });
});
