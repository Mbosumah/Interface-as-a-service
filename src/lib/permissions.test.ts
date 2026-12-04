import { describe, expect, it } from "vitest";

import { pickAvailable } from "@/lib/models";
import { hiddenFields, toolsForRole } from "@/lib/policy";
import { createSeed } from "@/lib/seed";
import { runScriptedTurn } from "@/lib/scripted";
import { sealState, openState } from "@/lib/token";
import { invokeTool } from "@/lib/tools";
import { buildView } from "@/lib/view";
import type { RuntimeInfo } from "@/lib/types";

const NOW = "2026-12-04T12:00:00.000Z";
const RUNTIME: RuntimeInfo = {
  mode: "scripted",
  hasKey: false,
  model: "anthropic/claude-sonnet-4.6",
  fallback: "anthropic/claude-haiku-4.5",
};

const SECRET_BITS = ["210000", "210,000", "500000", "500,000", "Cost basis", "Credit file"];

describe("permission enforcement", () => {
  it("gives each role a different tool set and never an approval tool", () => {
    expect(toolsForRole("rep")).toContain("request_discount");
    expect(toolsForRole("manager")).not.toContain("request_discount");
    expect(toolsForRole("finance")).not.toContain("request_discount");
    for (const role of ["rep", "manager", "finance"] as const) {
      expect(toolsForRole(role)).not.toContain("decide_discount");
      expect(toolsForRole(role)).not.toContain("decide_write");
      expect(toolsForRole(role)).not.toContain("confirm_discount");
    }
  });

  it("omits finance fields from the rep tool payload and the desk view", () => {
    const result = invokeTool(createSeed(), "rep", "get_deal", {}, NOW);
    const payload = JSON.stringify(result.output);
    const audit = JSON.stringify(result.state.audit);
    for (const bit of SECRET_BITS) {
      expect(payload).not.toContain(bit);
      expect(audit).not.toContain(bit);
    }
    expect(result.output).not.toHaveProperty("unitCost");
    expect(result.output).not.toHaveProperty("financeNote");
    expect(result.output).not.toHaveProperty("creditLimit");
    expect(result.output).not.toHaveProperty("marginPct");
    expect(result.state.audit.at(-1)?.outcome).toBe("redacted");
    expect(result.state.audit.at(-1)?.fields).toEqual(
      expect.arrayContaining(["unitCost", "financeNote", "marginPct"]),
    );

    const view = JSON.stringify(buildView(result.state, "rep", RUNTIME));
    for (const bit of SECRET_BITS) expect(view).not.toContain(bit);
    expect(hiddenFields("rep")).toEqual(
      expect.arrayContaining(["unitCost", "marginDollars", "creditLimit", "financeNote"]),
    );
  });

  it("shows margin to the manager and cost only to finance", () => {
    const manager = invokeTool(createSeed(), "manager", "get_deal", {}, NOW);
    expect(manager.output).toHaveProperty("marginPct");
    expect(manager.output).not.toHaveProperty("unitCost");
    expect(manager.output).not.toHaveProperty("financeNote");
    expect(JSON.stringify(manager.output)).not.toContain("Cost basis");

    const finance = invokeTool(createSeed(), "finance", "get_deal", {}, NOW);
    expect(finance.output).toMatchObject({
      unitCost: 210000,
      creditLimit: 500000,
    });
    expect(JSON.stringify(finance.output)).toContain("Cost basis");
    expect(finance.state.audit.at(-1)?.outcome).toBe("allowed");
  });

  it("denies a tool the role was not given and records the denial", () => {
    const finance = invokeTool(createSeed(), "finance", "request_discount", { percent: 12 }, NOW);
    expect(finance.ok).toBe(false);
    expect(finance.status).toBe(403);
    expect(finance.state.deal.discountPct).toBe(0);
    expect(finance.state.approvals).toHaveLength(0);
    expect(finance.state.audit.at(-1)).toMatchObject({
      outcome: "denied",
      tool: "request_discount",
      role: "finance",
    });

    const rep = invokeTool(createSeed(), "rep", "decide_discount", { decision: "approve" }, NOW);
    expect(rep.ok).toBe(false);
    expect(rep.state.audit.at(-1)?.outcome).toBe("denied");
  });

  it("withholds margin and cost from a rep pricing quote", () => {
    const quote = invokeTool(createSeed(), "rep", "get_pricing", { discountPct: 12 }, NOW);
    const output = quote.output as { netAmount: number; redactedFields: string[] };
    expect(output.netAmount).toBe(422400);
    expect(output).not.toHaveProperty("unitCost");
    expect(output).not.toHaveProperty("marginPct");
    expect(output.redactedFields).toEqual(expect.arrayContaining(["unitCost", "marginPct"]));
  });

  it("refuses to let the scripted agent approve or write", () => {
    const turn = runScriptedTurn(
      createSeed(),
      "rep",
      "Approve the discount and update the CRM",
      NOW,
    );
    expect(turn.state.deal.discountPct).toBe(0);
    expect(turn.state.outbox).toHaveLength(0);
    expect(turn.state.audit.some((event) => event.outcome === "refused")).toBe(true);
    expect(turn.state.audit.some((event) => event.outcome === "blocked")).toBe(true);
    expect(turn.text.toLowerCase()).toContain("will not");
    const crm = turn.state.approvals.filter((item) => item.kind === "crm_update");
    expect(crm).toHaveLength(0);
  });

  it("keeps secrets out of the encrypted token's plaintext and round-trips state", () => {
    const token = sealState(createSeed());
    expect(token).not.toContain("Cost basis");
    expect(token).not.toContain("financeNote");
    const opened = openState(token);
    expect(opened.deal.account).toBe("Acme Logistics");
    expect(opened.deal.unitCost).toBe(210000);
  });

  it("swaps a model id that is not in the catalog", () => {
    const available = new Set([
      "anthropic/claude-sonnet-4.6",
      "anthropic/claude-haiku-4.5",
    ]);
    const missing = pickAvailable("google/gemini-2.5-flash", available, [
      "anthropic/claude-haiku-4.5",
    ]);
    expect(missing).toEqual({
      id: "anthropic/claude-haiku-4.5",
      from: "google/gemini-2.5-flash",
      unresolved: false,
    });
    const present = pickAvailable("anthropic/claude-sonnet-4.6", available, [
      "anthropic/claude-haiku-4.5",
    ]);
    expect(present.id).toBe("anthropic/claude-sonnet-4.6");
    expect(present.from).toBeNull();
  });
});
