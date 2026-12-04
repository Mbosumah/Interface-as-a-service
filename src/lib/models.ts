/**
 * Defaults checked against https://openrouter.ai/api/v1/models on 2026-12-04.
 * Both ids were in the live catalog. google/gemini-2.5-flash was not, so it is
 * not used. If a configured id disappears, resolveModels swaps to the first
 * current candidate that is listed.
 */
export const DEFAULT_MODEL = "anthropic/claude-sonnet-4.6";
export const FALLBACK_MODEL = "anthropic/claude-haiku-4.5";

const PRIMARY_CANDIDATES = [
  DEFAULT_MODEL,
  "anthropic/claude-sonnet-4.5",
  "anthropic/claude-sonnet-5",
  "openai/gpt-5.4",
  "openai/gpt-4.1",
];

const FALLBACK_CANDIDATES = [
  FALLBACK_MODEL,
  "anthropic/claude-haiku-5.5",
  "openai/gpt-4.1-mini",
  "openai/gpt-4o-mini",
  "google/gemini-2.5-flash-lite",
  "google/gemini-3.5-flash",
];

export type ModelPick = {
  id: string;
  from: string | null;
  unresolved: boolean;
};

export function configuredModelIds(): { model: string; fallback: string } {
  return {
    model: process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL,
    fallback: process.env.OPENROUTER_FALLBACK_MODEL?.trim() || FALLBACK_MODEL,
  };
}

export function pickAvailable(
  requested: string,
  available: Set<string>,
  candidates: string[],
): ModelPick {
  if (available.has(requested)) return { id: requested, from: null, unresolved: false };
  const next = candidates.find((id) => available.has(id));
  if (!next) return { id: requested, from: null, unresolved: true };
  return { id: next, from: requested, unresolved: false };
}

export function runtimeMode(): "scripted" | "live" {
  if (process.env.DEMO_MODE === "scripted") return "scripted";
  if (process.env.DEMO_MODE === "live") return "live";
  return process.env.OPENROUTER_API_KEY ? "live" : "scripted";
}

export function runtimeInfo() {
  const ids = configuredModelIds();
  return {
    mode: runtimeMode(),
    hasKey: Boolean(process.env.OPENROUTER_API_KEY),
    model: ids.model,
    fallback: ids.fallback,
  };
}

let catalogCache: { at: number; ids: Set<string> } | null = null;

export async function loadModelCatalog(): Promise<Set<string>> {
  if (catalogCache && Date.now() - catalogCache.at < 10 * 60 * 1000) {
    return catalogCache.ids;
  }
  const response = await fetch("https://openrouter.ai/api/v1/models", {
    headers: { accept: "application/json" },
  });
  if (!response.ok) throw new Error(`OpenRouter model list returned ${response.status}.`);
  const body = (await response.json()) as { data?: { id?: string }[] };
  const ids = new Set(
    (body.data ?? []).map((model) => model.id).filter((id): id is string => Boolean(id)),
  );
  catalogCache = { at: Date.now(), ids };
  return ids;
}

export async function resolveModels(): Promise<{
  model: string;
  fallback: string;
  swaps: { from: string; to: string }[];
  verified: boolean;
}> {
  const configured = configuredModelIds();
  try {
    const available = await loadModelCatalog();
    const primary = pickAvailable(configured.model, available, PRIMARY_CANDIDATES);
    const secondary = pickAvailable(
      configured.fallback,
      available,
      FALLBACK_CANDIDATES.filter((id) => id !== primary.id),
    );
    const swaps: { from: string; to: string }[] = [];
    if (primary.from) swaps.push({ from: primary.from, to: primary.id });
    if (secondary.from) swaps.push({ from: secondary.from, to: secondary.id });
    return { model: primary.id, fallback: secondary.id, swaps, verified: true };
  } catch {
    return {
      model: configured.model,
      fallback: configured.fallback,
      swaps: [],
      verified: false,
    };
  }
}

export { FALLBACK_CANDIDATES, PRIMARY_CANDIDATES };
