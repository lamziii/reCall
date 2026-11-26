// Recall's AI tiers — what users pick in Settings → AI (and per request). The client only ever sends
// a tier NAME; the model, effort and safeguards are chosen here, server-side, so a client can never
// ask for an arbitrary model. Mirrors web/src/data/ai/model-tiers.ts (labels only).
//
//   Recall Apollo  Claude Haiku 5.5   effort low     $0.10 / $0.50 per 1M tokens   fastest, cheapest
//   Recall Vanta   Claude Sonnet 5.5  effort medium  $2 / $10                       the default
//   Recall Nova    Claude Opus 5.5    effort high    $4 / $20                       hardest meetings
//
// Thinking: all three run adaptive thinking (omitting `thinking` = adaptive on these models), with
// depth set by `output_config.effort`. Opus 5.5 / Sonnet 5.5 reject `thinking: {type: "disabled"}`,
// so effort is the only knob — never send `thinking` from here.
//
// Refusal fallbacks: Sonnet 5.5 and Opus 5.5 requests carry the server-side `fallbacks: "default"`
// parameter (beta `server-side-fallback-2026-07-01`), so a safety-classifier decline is re-run on a
// fallback model inside the same call instead of failing. Haiku 5.5 has no server-side fallback.

import Anthropic from "@anthropic-ai/sdk";

export type ModelTier = "apollo" | "vanta" | "nova";
export type Effort = "low" | "medium" | "high";

export interface TierConfig {
  label: string;
  model: string;
  effort: Effort;
  /** How many Recall AI questions one answer on this tier counts as against the monthly limit. */
  questionWeight: number;
  /** Whether to send server-side refusal fallbacks (not available on Haiku 5.5). */
  fallbacks: boolean;
}

export const MODEL_TIERS: Record<ModelTier, TierConfig> = {
  apollo: { label: "Recall Apollo", model: "claude-haiku-5-5", effort: "low", questionWeight: 1, fallbacks: false },
  vanta: { label: "Recall Vanta", model: "claude-sonnet-5-5", effort: "medium", questionWeight: 1, fallbacks: true },
  nova: { label: "Recall Nova", model: "claude-opus-5-5", effort: "high", questionWeight: 2, fallbacks: true },
};

export const DEFAULT_TIER: ModelTier = "vanta";

export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** Validates a client-supplied tier name; anything unknown falls back to the default tier. */
export function parseTier(value: unknown): ModelTier {
  return typeof value === "string" && value in MODEL_TIERS ? (value as ModelTier) : DEFAULT_TIER;
}

/**
 * The tier-specific part of a Messages request body. Spread into the request (built untyped, as the
 * project's SDK version predates `output_config` / `fallbacks` in its types), and send it through
 * `client.beta.messages` with `betas` when `betas` is non-empty.
 */
export function tierRequest(tier: ModelTier, extraOutputConfig: Record<string, unknown> = {}) {
  const cfg = MODEL_TIERS[tier];
  return {
    model: cfg.model,
    output_config: { effort: cfg.effort, ...extraOutputConfig },
    ...(cfg.fallbacks ? { fallbacks: "default", betas: [FALLBACK_BETA] } : {}),
  };
}

/** True when the request must go through `client.beta.messages` (it carries beta parameters). */
export function needsBeta(tier: ModelTier): boolean {
  return MODEL_TIERS[tier].fallbacks;
}

/** Merges a request body with a tier (model, effort, fallbacks), keeping any output_config.format. */
function withTier(tier: ModelTier, body: Record<string, unknown>) {
  const outputConfig = (body.output_config as Record<string, unknown> | undefined) ?? {};
  return { ...body, ...tierRequest(tier, outputConfig) };
}

/** Non-streaming request on a tier. Returns the final Message (fallback blocks may precede text). */
export async function createOnTier(client: Anthropic, tier: ModelTier, body: Record<string, unknown>): Promise<Anthropic.Messages.Message> {
  const req = withTier(tier, body);
  const res = needsBeta(tier) ? await client.beta.messages.create(req as any) : await client.messages.create(req as any);
  return res as unknown as Anthropic.Messages.Message;
}

/** Streaming request on a tier (same event shape on both endpoints for text deltas). */
export function streamOnTier(client: Anthropic, tier: ModelTier, body: Record<string, unknown>) {
  const req = withTier(tier, body);
  return (needsBeta(tier) ? client.beta.messages.stream(req as any) : client.messages.stream(req as any)) as unknown as ReturnType<
    Anthropic["messages"]["stream"]
  >;
}

/** First text block of a response (skips thinking / fallback blocks). */
export function firstText(message: Anthropic.Messages.Message): string | null {
  const block = message.content.find((b) => b.type === "text");
  return block && block.type === "text" ? block.text : null;
}
