// Server-only: the single place that builds an Anthropic client for a project
// and the single place that meters non-turn model usage against the case
// token budget.
//
// Every model call site in the app must go through `anthropicForProject` so
// BYOK projects always bill to their own key, and through `recordModelUsage`
// so ingest-time / review-time spend is visible in the budget.
import Anthropic from "@anthropic-ai/sdk";

export type ProjectAiClient = {
  anthropic: Anthropic;
  mode: "managed" | "byok";
};

export async function anthropicForProject(projectId: string): Promise<ProjectAiClient> {
  const { resolveAiConfigForProject } = await import("./ai-config.server");
  const cfg = await resolveAiConfigForProject(projectId);
  return { anthropic: new Anthropic({ apiKey: cfg.apiKey }), mode: cfg.mode };
}

export type UsageLike = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
} | null | undefined;

// Prompt caching changes what a token actually costs us: a cache read is ~10%
// of a fresh input token, writing a cache entry is ~1.25x. Charging all three
// at 1:1 (as we used to) would bill the customer full price for context we are
// re-reading cheaply, so the budget they bought has to be weighted the same way
// the provider bills us.
export const CACHE_READ_WEIGHT = 0.1;
export const CACHE_WRITE_WEIGHT = 1.25;

export type BilledUsage = {
  input: number;
  cacheRead: number;
  cacheWrite: number;
  output: number;
  billedIn: number;
  billedOut: number;
};

export function billedUsage(usage: UsageLike): BilledUsage {
  const u = usage ?? {};
  const input = Number(u.input_tokens ?? 0);
  const cacheRead = Number(u.cache_read_input_tokens ?? 0);
  const cacheWrite = Number(u.cache_creation_input_tokens ?? 0);
  const output = Number(u.output_tokens ?? 0);
  const billedIn = Math.round(
    input + cacheRead * CACHE_READ_WEIGHT + cacheWrite * CACHE_WRITE_WEIGHT,
  );
  return { input, cacheRead, cacheWrite, output, billedIn, billedOut: output };
}

/**
 * Charge a model response against the case token budget and log the call so
 * per-case burn is visible before a customer hits their ceiling. BYOK projects
 * pay their provider directly, so their usage is not metered against a budget
 * (it is still logged, for visibility).
 *
 * Best-effort: metering must never break the calling flow.
 */
export async function recordModelUsage(
  projectId: string,
  usage: UsageLike,
  mode: "managed" | "byok",
  label = "model",
): Promise<void> {
  try {
    const b = billedUsage(usage);
    if (b.input <= 0 && b.cacheRead <= 0 && b.cacheWrite <= 0 && b.output <= 0) return;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (mode !== "byok" && (b.billedIn > 0 || b.billedOut > 0)) {
      await supabaseAdmin.rpc("consume_case_tokens", {
        _project_id: projectId,
        _in: b.billedIn,
        _out: b.billedOut,
      });
    }

    await supabaseAdmin.from("model_usage_events").insert({
      project_id: projectId,
      label,
      ai_mode: mode,
      input_tokens: b.input,
      cache_read_tokens: b.cacheRead,
      cache_write_tokens: b.cacheWrite,
      output_tokens: b.output,
      billed_tokens: mode === "byok" ? 0 : b.billedIn + b.billedOut,
    });
  } catch (e) {
    console.warn(`token metering failed (${label})`, e);
  }
}

