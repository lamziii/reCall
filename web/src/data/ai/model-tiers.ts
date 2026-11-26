/**
 * Recall's AI tiers, as the user sees them. The client only ever sends a tier NAME; the model and
 * effort behind each are chosen server-side (firebase/functions/src/ai/model-tiers.ts), so a client
 * can never pick an arbitrary model. Keep the names and order in sync with that file.
 */
export type ModelTier = 'glimpse' | 'focus' | 'deep'

export interface TierInfo {
  id: ModelTier
  name: string
  /** One line on what it's for. */
  tagline: string
  /** Which Claude model runs it — shown so people know what they're choosing. */
  engine: string
  /** How many Recall AI questions one answer counts as. */
  questionWeight: number
}

export const MODEL_TIERS: TierInfo[] = [
  { id: 'glimpse', name: 'Glimpse', tagline: 'Fastest and lightest. Quick answers, simple meetings.', engine: 'Claude Haiku', questionWeight: 1 },
  { id: 'focus', name: 'Focus', tagline: 'Balanced. The right choice for most meetings.', engine: 'Claude Sonnet', questionWeight: 1 },
  { id: 'deep', name: 'Deep Recall', tagline: 'Most thorough. Long or complex meetings. Counts as 2 questions.', engine: 'Claude Opus', questionWeight: 2 },
]

export const DEFAULT_TIER: ModelTier = 'focus'

export function tierInfo(id: ModelTier): TierInfo {
  return MODEL_TIERS.find((t) => t.id === id) ?? MODEL_TIERS[1]!
}

export function isModelTier(v: unknown): v is ModelTier {
  return v === 'glimpse' || v === 'focus' || v === 'deep'
}
