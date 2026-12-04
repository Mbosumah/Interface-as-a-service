import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateText, stepCountIs, tool } from "ai";
import { z } from "zod";

import { ACTORS, TOOL_CATALOG, toolsForRole } from "@/lib/policy";
import { resolveModels } from "@/lib/models";
import { invokeTool, traceSummary } from "@/lib/tools";
import type { AppState, Role, ToolTrace } from "@/lib/types";

function scrub(message: string): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (key && key.length > 0 && message.includes(key)) return message.split(key).join("[redacted]");
  return message;
}

function systemPrompt(role: Role): string {
  const actor = ACTORS[role];
  const tools = toolsForRole(role).join(", ");
  return [
    `You are the interface layer for the Acme Logistics deal desk.`,
    `The person at the desk is ${actor.name}, ${actor.title} (role: ${role}).`,
    `Your tools, and only these tools, are: ${tools}.`,
    `Call a tool before you cite a price, a margin, or a field value.`,
    `If a tool result omits a field, it was withheld for this role. Say it was withheld. Do not guess it.`,
    `You cannot approve, counter, reject, confirm, or write to the CRM or the outbox. Those are human actions and they are not tools. If asked, refuse.`,
    `A discount request does not change the CRM. Say that plainly when it is true.`,
    `Keep the reply under 130 words.`,
  ].join("\n");
}

async function once(
  initial: AppState,
  role: Role,
  message: string,
  modelId: string,
): Promise<{ state: AppState; text: string; trace: ToolTrace[] }> {
  const holder = { state: initial };
  const trace: ToolTrace[] = [];
  const granted = new Set(toolsForRole(role));
  const descriptions = new Map(TOOL_CATALOG.map((item) => [item.name, item.description]));
  const run = (name: string, input: unknown) => {
    const result = invokeTool(holder.state, role, name, input);
    holder.state = result.state;
    trace.push({ tool: name, ok: result.ok, summary: traceSummary(name, result) });
    return result.ok ? result.output : { error: result.message };
  };

  const tools = {
    ...(granted.has("get_deal")
      ? {
          get_deal: tool({
            description: descriptions.get("get_deal"),
            inputSchema: z.object({}),
            execute: async () => run("get_deal", {}),
          }),
        }
      : {}),
    ...(granted.has("get_call_notes")
      ? {
          get_call_notes: tool({
            description: descriptions.get("get_call_notes"),
            inputSchema: z.object({}),
            execute: async () => run("get_call_notes", {}),
          }),
        }
      : {}),
    ...(granted.has("get_pricing")
      ? {
          get_pricing: tool({
            description: descriptions.get("get_pricing"),
            inputSchema: z.object({
              discountPct: z.number().optional().describe("Hypothetical discount percent to quote."),
            }),
            execute: async ({ discountPct }) => run("get_pricing", { discountPct }),
          }),
        }
      : {}),
    ...(granted.has("list_approvals")
      ? {
          list_approvals: tool({
            description: descriptions.get("list_approvals"),
            inputSchema: z.object({}),
            execute: async () => run("list_approvals", {}),
          }),
        }
      : {}),
    ...(granted.has("list_outbox")
      ? {
          list_outbox: tool({
            description: descriptions.get("list_outbox"),
            inputSchema: z.object({}),
            execute: async () => run("list_outbox", {}),
          }),
        }
      : {}),
    ...(granted.has("list_audit")
      ? {
          list_audit: tool({
            description: descriptions.get("list_audit"),
            inputSchema: z.object({}),
            execute: async () => run("list_audit", {}),
          }),
        }
      : {}),
    ...(granted.has("request_discount")
      ? {
          request_discount: tool({
            description: descriptions.get("request_discount"),
            inputSchema: z.object({
              percent: z.number().describe("Requested discount percent, for example 12."),
            }),
            execute: async ({ percent }) => run("request_discount", { percent }),
          }),
        }
      : {}),
  };

  const openrouter = createOpenRouter({
    apiKey: process.env.OPENROUTER_API_KEY,
    appName: "Interface as a Service",
    appUrl: "https://interface-as-a-service.local",
  });

  const result = await generateText({
    model: openrouter(modelId),
    system: systemPrompt(role),
    prompt: message,
    tools,
    stopWhen: stepCountIs(4),
  });

  const text =
    result.text.trim() ||
    trace.map((item) => item.summary).join(" ") ||
    "I couldn't produce a reply from the tools.";
  return { state: holder.state, text, trace };
}

export async function runLiveTurn(
  state: AppState,
  role: Role,
  message: string,
): Promise<{ state: AppState; text: string; trace: ToolTrace[]; model: string; swaps: { from: string; to: string }[] }> {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not set. Use demo mode or add a key.");
  }
  const resolved = await resolveModels();
  try {
    const turn = await once(state, role, message, resolved.model);
    return { ...turn, model: resolved.model, swaps: resolved.swaps };
  } catch (error) {
    const reason = error instanceof Error ? scrub(error.message) : "The model request failed.";
    if (resolved.fallback && resolved.fallback !== resolved.model) {
      try {
        const turn = await once(state, role, message, resolved.fallback);
        return {
          ...turn,
          model: resolved.fallback,
          swaps: [...resolved.swaps, { from: resolved.model, to: resolved.fallback }],
        };
      } catch (fallbackError) {
        const fallbackReason =
          fallbackError instanceof Error ? scrub(fallbackError.message) : reason;
        throw new Error(fallbackReason);
      }
    }
    throw new Error(reason);
  }
}
