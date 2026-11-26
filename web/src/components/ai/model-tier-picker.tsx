'use client'

/**
 * Picks one of Recall's AI models (Recall Apollo / Vanta / Nova). Two shapes:
 *  - 'cards'   — Settings → AI: all three side by side with what each is for.
 *  - 'compact' — a small select next to an AI action (Enhance notes, Recall AI composer).
 */
import { MODEL_TIERS, type ModelTier } from '@/data/ai/model-tiers'
import { cn } from '@/lib/utils'

export function ModelTierPicker({
  value,
  onChange,
  variant = 'cards',
  className,
}: {
  value: ModelTier
  onChange: (tier: ModelTier) => void
  variant?: 'cards' | 'compact'
  className?: string
}) {
  if (variant === 'compact') {
    return (
      <select
        aria-label="AI model"
        value={value}
        onChange={(e) => onChange(e.target.value as ModelTier)}
        title={MODEL_TIERS.find((t) => t.id === value)?.tagline}
        className={cn('focus-ring rounded-md border border-border bg-surface px-2 py-1 text-caption text-foreground', className)}
      >
        {MODEL_TIERS.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    )
  }

  return (
    <div role="radiogroup" aria-label="AI model" className={cn('grid gap-2 sm:grid-cols-3', className)}>
      {MODEL_TIERS.map((t) => {
        const selected = t.id === value
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(t.id)}
            className={cn(
              'focus-ring flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-fast',
              selected ? 'border-border-accent bg-accent-muted' : 'border-border hover:bg-surface-hover',
            )}
          >
            <span className="text-small font-semibold text-foreground">{t.fullName}</span>
            <span className="-mt-0.5 text-caption text-subtle-foreground">{t.engine}</span>
            <span className="mt-1 text-caption leading-snug text-muted-foreground">{t.tagline}</span>
          </button>
        )
      })}
    </div>
  )
}
