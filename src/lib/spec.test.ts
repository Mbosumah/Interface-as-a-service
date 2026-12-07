import { describe, expect, it } from "vitest";

import { adapters } from "@/lib/adapters";
import { matchesAcmeRequest, runScripted } from "@/lib/scripted-run";

import { isRedacted } from "@/lib/domain";
import {
  decideDiscount,
  executeAction,
  followThrough,
  presentOpportunity,
  pricingOptions,
  proposeDiscount,
  readOpportunity,
  startRun,
} from "@/lib/engine";
import { marginFor } from "@/lib/price";
import { freshState } from "@/lib/token";
import { userByRole } from "@/lib/store";

const NOW = "2026-12-04T19:32:00.000Z";

function repView() {
  const state = freshState();
  const rep = userByRole(state, "rep");
  return presentOpportunity(state, rep);
}

describe("adapters", () => {
  it("exposes the four demo systems behind one contract", () => {
    expect(adapters.map((adapter) => adapter.id)).toEqual([
      "demo-crm",
      "demo-notes",
      "pricing-svc",
      "demo-outbox",
    ]);
    expect(adapters.every((adapter) => adapter.simulated)).toBe(true);
    expect(adapters.find((adapter) => adapter.id === "pricing-svc")?.kind).toBe("headless");
  });
});

describe("voice requests", () => {
  it("treats a rough spoken Acme request as the scripted flow and records Voice", async () => {
    const state = freshState();
    const sam = userByRole(state, "rep");
    expect(matchesAcmeRequest("um handle the acme discount request from today's call")).toBe(true);
    expect(matchesAcmeRequest("twelve percent off the acme renewal")).toBe(true);
    expect(matchesAcmeRequest("what's the weather")).toBe(false);
    const result = await runScripted(
      state,
      sam,
      "Handle Acme's discount request from today's call",
      "visual",
      NOW,
      undefined,
      "voice",
    );
    expect(result.state.actions[0]?.status).toBe("escalated");
    expect(result.state.metrics[0]).toMatchObject({ inputSource: "voice", mode: "visual" });
    expect(result.state.audit[0]).toMatchObject({ action: "start", inputSource: "voice" });
    expect(result.state.audit.some((event) => event.action === "escalate" && event.inputSource === "voice")).toBe(true);
  });
});

describe("price book", () => {
  it("computes the spec ACV and TCV from seats and list price", () => {
    const state = freshState();
    const finance = userByRole(state, "finance");
    const options = pricingOptions(state, finance);
    const row = (pct: number) => options.rows.find((item) => item.discountPct === pct);
    expect(row(10)).toMatchObject({ acv: 108_000, tcv: 216_000, marginPct: 38.9 });
    expect(row(12)).toMatchObject({ acv: 105_600, tcv: 211_200, marginPct: 37.5 });
    expect(row(15)).toMatchObject({ acv: 102_000, tcv: 204_000, floorACV: 102_000, floorTCV: 204_000 });
    expect(marginFor(600, 330, 12)).toBe(37.5);
    expect(marginFor(600, 330, 10)).toBe(38.9);
    const list = presentOpportunity(state, finance);
    expect(list?.listACV).toBe(120_000);
    expect(list?.tcv).toBe(240_000);
    expect(list?.seats).toBe(200);
    expect(list?.costPerSeat).toBe(330);
  });
});

describe("permission enforcement", () => {
  it("hides margin, cost, and floor values from the rep and the manager", () => {
    const state = freshState();
    for (const role of ["rep", "manager"] as const) {
      const view = presentOpportunity(state, userByRole(state, role));
      const json = JSON.stringify(view);
      expect(isRedacted(view?.marginPct)).toBe(true);
      expect(isRedacted(view?.costPerSeat)).toBe(true);
      expect(isRedacted(view?.floorACV)).toBe(true);
      expect(json).not.toContain("330");
      expect(json).not.toContain("37.5");
      expect(json).not.toContain("102000");
      expect(json).not.toContain("102,000");
      const priced = JSON.stringify(pricingOptions(state, userByRole(state, role)));
      expect(priced).not.toContain("37.5");
      expect(priced).not.toContain("330");
      expect(priced).toContain("105600");
    }
  });

  it("shows those fields to finance", () => {
    const state = freshState();
    const view = presentOpportunity(state, userByRole(state, "finance"));
    expect(view?.costPerSeat).toBe(330);
    expect(view?.floorACV).toBe(102_000);
    expect(view?.marginPct).toBe(marginFor(600, 330, 0));
  });

  it("does not put finance values in the rep read audit", () => {
    const state = freshState();
    const rep = userByRole(state, "rep");
    const read = readOpportunity(state, rep, NOW);
    const json = JSON.stringify(read.state.audit);
    expect(json).not.toContain("330");
    expect(json).not.toContain("37.5");
  });
});

describe("approval state machine", () => {
  it("escalates 12% to Dana and never executes it", () => {
    const state = freshState();
    const sam = userByRole(state, "rep");
    const dana = userByRole(state, "manager");
    const proposed = proposeDiscount(state, sam, 12, "2-year signature by Dec 18", NOW);
    expect(proposed.ok).toBe(true);
    expect(proposed.data?.status).toBe("escalated");
    expect(proposed.message).toContain("Dana Cole");
    expect(proposed.state.approvals[0]).toMatchObject({ routedToUserId: dana.id, requestedPct: 12, decision: "pending" });
    expect(proposed.state.opportunities.find((item) => item.id === "opp-acme")?.discountPct).toBe(0);
    expect(proposed.state.outbox).toHaveLength(0);
    expect(proposed.state.audit.at(-1)).toMatchObject({
      actor: "Sam Rivera",
      role: "rep",
      action: "escalate",
      authority: "rep_limit_10",
    });
  });

  it("returns 403 when the rep approves the escalated request and lets Dana approve", () => {
    const opened = proposeDiscount(freshState(), userByRole(freshState(), "rep"), 12, "term", NOW);
    const sam = userByRole(opened.state, "rep");
    const dana = userByRole(opened.state, "manager");
    const denied = decideDiscount(opened.state, sam, opened.data!.id, "approve", undefined, undefined, NOW);
    expect(denied.status).toBe(403);
    expect(denied.state.actions[0]?.status).toBe("escalated");
    const approved = decideDiscount(opened.state, dana, opened.data!.id, "approve", undefined, "Board pack", NOW);
    expect(approved.ok).toBe(true);
    expect(approved.state.actions[0]?.status).toBe("approved");
    expect(approved.state.opportunities.find((item) => item.id === "opp-acme")?.stage).toBe("Negotiation");
    expect(approved.state.audit.at(-1)).toMatchObject({
      actor: "Dana Cole",
      role: "manager",
      action: "approve",
      authority: "manager_limit_15",
      onBehalfOf: sam.id,
    });
  });

  it("routes a 17% request to Lee Park", async () => {
    const state = freshState();
    const sam = userByRole(state, "rep");
    const lee = userByRole(state, "finance");
    const result = await runScripted(state, sam, "Request 17% off the Acme renewal", "visual", NOW);
    expect(result.state.approvals[0]).toMatchObject({ routedToUserId: lee.id, requestedPct: 17 });
    expect(result.text).toContain("Lee Park");
    const dana = userByRole(result.state, "manager");
    expect(decideDiscount(result.state, dana, result.state.actions[0]!.id, "approve", undefined, undefined, NOW).status).toBe(403);
  });

  it("routes a request above 15% to Lee and blocks Dana", () => {
    const state = freshState();
    const sam = userByRole(state, "rep");
    const dana = userByRole(state, "manager");
    const lee = userByRole(state, "finance");
    const proposed = proposeDiscount(state, sam, 16, "aggressive", NOW);
    expect(proposed.state.approvals[0]?.routedToUserId).toBe(lee.id);
    const danaTry = decideDiscount(proposed.state, dana, proposed.data!.id, "approve", undefined, undefined, NOW);
    expect(danaTry.status).toBe(403);
    const leeOk = decideDiscount(proposed.state, lee, proposed.data!.id, "approve", undefined, undefined, NOW);
    expect(leeOk.ok).toBe(true);
    expect(leeOk.state.audit.at(-1)?.authority).toBe("finance_limit_25");
  });

  it("counters at 11% and rejects only with a reason", () => {
    const opened = proposeDiscount(freshState(), userByRole(freshState(), "rep"), 12, "term", NOW);
    const dana = userByRole(opened.state, "manager");
    const missing = decideDiscount(opened.state, dana, opened.data!.id, "reject", undefined, "  ", NOW);
    expect(missing.status).toBe(400);
    const rejected = decideDiscount(opened.state, dana, opened.data!.id, "reject", undefined, "Hold the reference price", NOW);
    expect(rejected.ok).toBe(true);
    expect(rejected.state.actions[0]?.status).toBe("rejected");
    const countered = decideDiscount(opened.state, dana, opened.data!.id, "counter", 11, undefined, NOW);
    expect(countered.ok).toBe(true);
    expect(countered.state.approvals[0]?.counterPct).toBe(11);
    expect(countered.state.opportunities.find((item) => item.id === "opp-acme")?.discountPct).toBe(0);
  });

  it("writes the CRM and queues the email only after explicit approvals", () => {
    let state = startRun(freshState(), userByRole(freshState(), "rep"), "visual", NOW);
    const sam = userByRole(state, "rep");
    const dana = userByRole(state, "manager");
    const lee = userByRole(state, "finance");
    state = proposeDiscount(state, sam, 12, "term", NOW).state;
    const discount = state.actions[0]!;
    state = decideDiscount(state, dana, discount.id, "approve", undefined, undefined, NOW).state;
    const drafts = followThrough(state, sam, NOW);
    state = drafts.state;
    const crm = state.actions.find((item) => item.type === "crm_update")!;
    const email = state.actions.find((item) => item.type === "email")!;
    expect(crm.payload).toMatchObject({ amountACV: 105_600, stage: "Commit", termMonths: 24 });
    expect(String(email.payload.body)).not.toMatch(/margin|cost|floor/i);
    expect(state.outbox).toHaveLength(0);
    expect(state.opportunities.find((item) => item.id === "opp-acme")?.stage).toBe("Negotiation");

    const financeWrite = executeAction(state, lee, email.id, undefined, NOW);
    expect(financeWrite.status).toBe(403);
    const danaEmail = executeAction(state, dana, email.id, undefined, NOW);
    expect(danaEmail.status).toBe(403);

    const written = executeAction(state, sam, crm.id, undefined, NOW);
    expect(written.ok).toBe(true);
    expect(written.message).toContain("Written to Demo CRM");
    expect(written.message).toContain("Sam Rivera");
    expect(written.message).toContain("Dana Cole");
    expect(written.state.opportunities.find((item) => item.id === "opp-acme")).toMatchObject({
      stage: "Commit",
      discountPct: 12,
    });
    const queued = executeAction(written.state, sam, email.id, { body: String(email.payload.body) }, NOW);
    expect(queued.message).toBe("Queued in Demo outbox (not sent).");
    expect(queued.state.outbox).toHaveLength(1);
    expect(queued.state.outbox[0]?.status).toBe("not_sent");
    expect(queued.state.metrics.at(-1)?.completedAt).toBe(NOW);
  });
});
