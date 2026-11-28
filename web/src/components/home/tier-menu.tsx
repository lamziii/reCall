import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { DEFAULT_TIER, MODEL_TIERS, isModelTier, tierInfo } from '@/data/ai/model-tiers'
import { useRecallPreferences } from '@/settings/settings-context'

/**
 * The composer's model switch (Recall Apollo / Vanta / Nova). Writes the same preference as
 * Settings → AI, so the choice sticks for every Recall AI answer.
 */
export function TierMenu() {
  const { preferences, updateSection } = useRecallPreferences()
  const value = isModelTier(preferences.ai.modelTier) ? preferences.ai.modelTier : DEFAULT_TIER
  const current = tierInfo(value)
  const [open, setOpen] = useState(false)

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger>
        <button
          type="button"
          aria-label={`AI model: ${current.fullName}`}
          className="focus-ring inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-small text-muted-foreground transition-fast hover:bg-surface-hover hover:text-foreground"
        >
          {current.name}
          <ChevronDown className="size-3.5" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent placement="bottom-end" width={288}>
        {MODEL_TIERS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => {
              updateSection('ai', { modelTier: t.id })
              setOpen(false)
            }}
            className="flex w-full items-start gap-3 rounded-md px-2.5 py-2 text-left outline-none transition-fast hover:bg-surface-hover focus-visible:bg-surface-hover"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-small font-medium text-foreground">{t.fullName}</span>
              <span className="text-caption leading-snug text-subtle-foreground">{t.tagline}</span>
            </span>
            <Check className={t.id === value ? 'mt-0.5 size-4 shrink-0 text-accent' : 'mt-0.5 size-4 shrink-0 opacity-0'} aria-hidden />
          </button>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
