import { Tooltip } from '@/components/ui/tooltip'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { RecallAiIcon } from './recall-ai-icon'

/**
 * Top-right toolbar button that opens Recall AI. Matches the ghost IconButton dimensions of the
 * bell / theme / profile buttons; when the panel is open it takes the subtle selected treatment.
 * (Built as its own button rather than IconButton so the composed icon's sparkle keeps its size.)
 */
export function RecallAiTrigger({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <Tooltip content="Recall AI · Beta · Coming soon">
      <button
        type="button"
        data-tour="ai"
        aria-label="Open Recall AI"
        aria-pressed={open}
        onClick={onClick}
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-md' }),
          'size-11 sm:size-9',
          open && 'bg-surface-active text-foreground',
        )}
      >
        <RecallAiIcon />
      </button>
    </Tooltip>
  )
}
