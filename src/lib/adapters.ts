import { z } from "zod";

import type { DeskState, User } from "@/lib/domain";
import {
  executeAction,
  proposeCrmUpdate,
  proposeDiscount,
  proposeEmail,
  readNotes,
  readOpportunity,
  readPricing,
} from "@/lib/engine";

export type Capability = {
  name: string;
  mode: "read" | "propose" | "write";
  inputSchema: z.ZodType;
};

export type UserCtx = { user: User; state: DeskState; now: string };

export type AdapterResult = {
  data: unknown;
  source: { adapterId: string; displayName: string; simulated: boolean };
  redactedFields: string[];
};

export interface IntegrationAdapter {
  id: "demo-crm" | "demo-notes" | "pricing-svc" | "demo-outbox";
  displayName: string;
  kind: "saas" | "headless" | "execution";
  simulated: boolean;
  capabilities: Capability[];
  read(cap: string, input: unknown, ctx: UserCtx): Promise<AdapterResult>;
  propose(cap: string, input: unknown, ctx: UserCtx): Promise<AdapterResult>;
  execute(actionId: string, ctx: UserCtx): Promise<AdapterResult>;
}

const source = (id: IntegrationAdapter["id"], displayName: string) => ({
  adapterId: id,
  displayName,
  simulated: true as const,
});

export const demoCrm: IntegrationAdapter = {
  id: "demo-crm",
  displayName: "Demo CRM",
  kind: "saas",
  simulated: true,
  capabilities: [
    { name: "opportunity", mode: "read", inputSchema: z.object({ opportunityId: z.string().optional() }) },
    { name: "crm_update", mode: "propose", inputSchema: z.object({}) },
    { name: "crm_update", mode: "write", inputSchema: z.object({ actionId: z.string() }) },
  ],
  async read(_cap, _input, ctx) {
    const result = readOpportunity(ctx.state, ctx.user, ctx.now);
    ctx.state = result.state;
    return { data: result.data, source: source("demo-crm", "Demo CRM"), redactedFields: result.data?.redactedFields ?? [] };
  },
  async propose(_cap, _input, ctx) {
    const result = proposeCrmUpdate(ctx.state, ctx.user, ctx.now);
    ctx.state = result.state;
    return { data: result.data, source: source("demo-crm", "Demo CRM"), redactedFields: [] };
  },
  async execute(actionId, ctx) {
    const result = executeAction(ctx.state, ctx.user, actionId, undefined, ctx.now);
    ctx.state = result.state;
    return { data: result, source: source("demo-crm", "Demo CRM"), redactedFields: [] };
  },
};

export const demoNotes: IntegrationAdapter = {
  id: "demo-notes",
  displayName: "Demo Notes",
  kind: "saas",
  simulated: true,
  capabilities: [{ name: "call", mode: "read", inputSchema: z.object({ opportunityId: z.string().optional() }) }],
  async read(_cap, _input, ctx) {
    const result = readNotes(ctx.state, ctx.user, ctx.now);
    ctx.state = result.state;
    return { data: result.data, source: source("demo-notes", "Demo Notes"), redactedFields: [] };
  },
  async propose() {
    throw Object.assign(new Error("Demo Notes is read-only."), { code: "FORBIDDEN" });
  },
  async execute() {
    throw Object.assign(new Error("Demo Notes cannot execute writes."), { code: "FORBIDDEN" });
  },
};

export const pricingService: IntegrationAdapter = {
  id: "pricing-svc",
  displayName: "Pricing service (headless, demo)",
  kind: "headless",
  simulated: true,
  capabilities: [
    { name: "options", mode: "read", inputSchema: z.object({ discounts: z.array(z.number()).optional() }) },
    { name: "discount", mode: "propose", inputSchema: z.object({ pct: z.number(), rationale: z.string() }) },
  ],
  async read(_cap, _input, ctx) {
    const result = readPricing(ctx.state, ctx.user, ctx.now);
    ctx.state = result.state;
    return {
      data: result.data,
      source: source("pricing-svc", "Pricing service (headless, demo)"),
      redactedFields: result.data.redactedFields,
    };
  },
  async propose(_cap, input, ctx) {
    const parsed = z.object({ pct: z.number(), rationale: z.string() }).parse(input);
    const result = proposeDiscount(ctx.state, ctx.user, parsed.pct, parsed.rationale, ctx.now);
    ctx.state = result.state;
    return { data: result.data, source: source("pricing-svc", "Pricing service (headless, demo)"), redactedFields: [] };
  },
  async execute() {
    throw Object.assign(new Error("Pricing writes go through the approval endpoint."), { code: "FORBIDDEN" });
  },
};

export const demoOutbox: IntegrationAdapter = {
  id: "demo-outbox",
  displayName: "Demo outbox",
  kind: "execution",
  simulated: true,
  capabilities: [
    { name: "email", mode: "propose", inputSchema: z.object({}) },
    { name: "email", mode: "write", inputSchema: z.object({ actionId: z.string() }) },
  ],
  async read() {
    throw Object.assign(new Error("Read the outbox from the desk record."), { code: "VALIDATION" });
  },
  async propose(_cap, _input, ctx) {
    const result = proposeEmail(ctx.state, ctx.user, ctx.now);
    ctx.state = result.state;
    return { data: result.data, source: source("demo-outbox", "Demo outbox"), redactedFields: [] };
  },
  async execute(actionId, ctx) {
    const result = executeAction(ctx.state, ctx.user, actionId, undefined, ctx.now);
    ctx.state = result.state;
    return { data: result, source: source("demo-outbox", "Demo outbox"), redactedFields: [] };
  },
};

export const adapters = [demoCrm, demoNotes, pricingService, demoOutbox];

export async function guardedRead(adapter: IntegrationAdapter, cap: string, input: unknown, ctx: UserCtx) {
  const capability = adapter.capabilities.find((item) => item.name === cap && item.mode === "read");
  if (!capability) {
    return { code: "FORBIDDEN" as const, message: `${adapter.displayName} cannot read ${cap}.` };
  }
  return adapter.read(cap, input, ctx);
}
