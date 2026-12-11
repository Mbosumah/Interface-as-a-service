import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { stepCountIs, streamText, tool } from "ai";
import { z } from "zod";

import type { DeskState, InputSource, User } from "@/lib/domain";
import {
  buildCase,
  presentOpportunity,
  proposeCrmUpdate,
  proposeDiscount,
  proposeEmail,
  readCase,
  readNotes,
  readOpportunity,
  readPricing,
  startRun,
  toolsForRole,
} from "@/lib/engine";
import { resolveModels } from "@/lib/models";

function scrub(message: string): string {
  const key = process.env.OPENROUTER_API_KEY;
  return key && message.includes(key) ? message.split(key).join("[redacted]") : message;
}

async function once(
  initial: DeskState,
  user: User,
  message: string,
  mode: "visual" | "chat",
  modelId: string,
  now: string,
  inputSource: InputSource,
) {
  const holder = { state: startRun(initial, user, mode, now, inputSource) };
  const granted = new Set(toolsForRole(user.role));
  const callTool = (name: string, run: () => { state: DeskState; message?: string; data?: unknown }) => {
    if (!granted.has(name)) return { error: `${user.name} cannot use ${name}.` };
    const result = run();
    holder.state = result.state;
    return result.data ?? { message: result.message };
  };
  const tools = {
    ...(granted.has("crm_get_opportunity")
      ? {
          crm_get_opportunity: tool({
            description: "Read a Demo CRM opportunity. Finance-only fields are redacted for other roles.",
            inputSchema: z.object({ opportunityId: z.string().optional() }),
            execute: async () => callTool("crm_get_opportunity", () => {
              const result = readOpportunity(holder.state, user, now);
              return { state: result.state, data: result.data };
            }),
          }),
        }
      : {}),
    ...(granted.has("notes_get_call")
      ? {
          notes_get_call: tool({
            description: "Read Demo Notes for an opportunity.",
            inputSchema: z.object({ opportunityId: z.string().optional() }),
            execute: async () => callTool("notes_get_call", () => {
              const result = readNotes(holder.state, user, now);
              return { state: result.state, data: result.data };
            }),
          }),
        }
      : {}),
    ...(granted.has("pricing_get_options")
      ? {
          pricing_get_options: tool({
            description: "Quote discount options from the headless pricing service. Prices are computed from the price book.",
            inputSchema: z.object({ discounts: z.array(z.number()).optional() }),
            execute: async () => callTool("pricing_get_options", () => {
              const result = readPricing(holder.state, user, now);
              return { state: result.state, data: result.data };
            }),
          }),
        }
      : {}),
    ...(granted.has("build_approval_case")
      ? {
          build_approval_case: tool({
            description: "Summarize the discount case. Do not invent margin if it is redacted.",
            inputSchema: z.object({ requestedPct: z.number().optional() }),
            execute: async () => callTool("build_approval_case", () => {
              const result = readCase(holder.state, user, now);
              return { state: result.state, data: result.data };
            }),
          }),
        }
      : {}),
    ...(granted.has("propose_discount")
      ? {
          propose_discount: tool({
            description: "Request a discount. Over the rep limit this escalates. It never writes the CRM.",
            inputSchema: z.object({
              pct: z.number(),
              rationale: z.string(),
            }),
            execute: async ({ pct, rationale }) => callTool("propose_discount", () => {
              const result = proposeDiscount(holder.state, user, pct, rationale, now);
              return { state: result.state, data: { ok: result.ok, message: result.message, status: result.data?.status } };
            }),
          }),
        }
      : {}),
    ...(granted.has("propose_crm_update")
      ? {
          propose_crm_update: tool({
            description: "Propose a CRM field diff after a discount decision. Does not write.",
            inputSchema: z.object({}),
            execute: async () => callTool("propose_crm_update", () => {
              const result = proposeCrmUpdate(holder.state, user, now);
              return { state: result.state, data: { ok: result.ok, message: result.message } };
            }),
          }),
        }
      : {}),
    ...(granted.has("propose_email")
      ? {
          propose_email: tool({
            description: "Propose a follow-up email. It is not sent.",
            inputSchema: z.object({}),
            execute: async () => callTool("propose_email", () => {
              const result = proposeEmail(holder.state, user, now);
              return { state: result.state, data: { ok: result.ok, message: result.message } };
            }),
          }),
        }
      : {}),
  };

  const openrouter = createOpenRouter({
    apiKey: process.env.OPENROUTER_API_KEY,
    appName: "Interface as a Service",
    appUrl: "https://interface-as-a-service.local",
  });
  const result = streamText({
    model: openrouter(modelId),
    system: [
      `You are the interface layer for the Acme Logistics deal desk.`,
      `The signed-in user is ${user.name}, ${user.title} (${user.role}), discount limit ${user.discountLimitPct}%.`,
      `Tools you may call: ${[...granted].join(", ")}.`,
      `You have no execute tool. Never claim you approved, rejected, or wrote a record.`,
      `If a field is { redacted: true }, say it is Finance only. Do not guess margin, cost, or the floor price.`,
      `Prices must come from tool results, which are computed from the price book.`,
      `For "handle today's discount request", call crm_get_opportunity, notes_get_call, pricing_get_options, build_approval_case, then propose_discount at 12.`,
      presentOpportunity(holder.state, user)?.name ?? "",
      buildCase(holder.state, user).summary,
    ].join("\n"),
    prompt: message,
    tools,
    stopWhen: stepCountIs(10),
  });
  const text = (await result.text).trim() || "I pulled the tools I am allowed to use. The decision is still yours.";
  holder.state = { ...holder.state, lastMessage: text };
  return { state: holder.state, text, model: modelId };
}

export async function runLive(
  state: DeskState,
  user: User,
  message: string,
  mode: "visual" | "chat",
  now: string,
  inputSource: InputSource = "typed",
) {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not set.");
  }
  const resolved = await resolveModels();
  try {
    return await once(state, user, message, mode, resolved.model, now, inputSource);
  } catch (error) {
    const reason = error instanceof Error ? scrub(error.message) : "The model request failed.";
    if (resolved.fallback !== resolved.model) {
      return once(state, user, message, mode, resolved.fallback, now, inputSource);
    }
    throw new Error(reason);
  }
}
