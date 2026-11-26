/**
 * Recall's AI models, as the user sees them. The client only ever sends a tier ID; the Claude model
 * and effort behind each are chosen server-side (firebase/functions/src/ai/model-tiers.ts), so a
 * client can never pick an arbitrary model. Keep the IDs and order in sync with that file.
 *
 *   Recall Apollo — Claude Haiku   (light, fast, cheapest)
 *   Recall Vanta  — Claude Sonnet  (balanced, the default)
 *   Recall Nova   — Claude Opus    (deepest; counts as 2 questions)
 */
export type ModelTier = 'apollo' | 'vanta' | 'nova'

export interface TierInfo {
  id: ModelTier
  /** Short name for tight spots (a select, a chip). */
  name: string
  /** Full product name. */
  fullName: string
  /** One line on what it's for. */
  tagline: string
  /** Which Claude model runs it — shown so people know what they're choosing. */
  engine: string
  /** How many Recall AI questions one answer counts as. */
  questionWeight: number
}

export const MODEL_TIERS: TierInfo[] = [
  { id: 'apollo', name: 'Apollo', fullName: 'Recall Apollo', tagline: 'Fastest and lightest. Quick answers, simple meetings.', engine: 'Claude Haiku', questionWeight: 1 },
  { id: 'vanta', name: 'Vanta', fullName: 'Recall Vanta', tagline: 'Balanced. The right choice for most meetings.', engine: 'Claude Sonnet', questionWeight: 1 },
  { id: 'nova', name: 'Nova', fullName: 'Recall Nova', tagline: 'Most thorough. Long or complex meetings. Counts as 2 questions.', engine: 'Claude Opus', questionWeight: 2 },
]

export const DEFAULT_TIER: ModelTier = 'vanta'

export function tierInfo(id: ModelTier): TierInfo {
  return MODEL_TIERS.find((t) => t.id === id) ?? MODEL_TIERS[1]!
}

export function isModelTier(v: unknown): v is ModelTier {
  return v === 'apollo' || v === 'vanta' || v === 'nova'
}
