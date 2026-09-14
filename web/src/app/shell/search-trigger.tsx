import { Search } from '@/components/icons'
import { KeyboardShortcut } from '@/components/ui/keyboard-shortcut'
import { cn } from '@/lib/utils'

export interface SearchTriggerProps {
  onClick: () => void
  className?: string
}

/** Raycast-style search affordance — opens the command palette rather than searching inline. */
export function SearchTrigger({ onClick, className }: SearchTriggerProps) {
  return (
    <button
      type="button"
      aria-label="Search Recall"
      onClick={onClick}
      className={cn(
        'focus-ring flex size-11 shrink-0 items-center justify-center gap-2.5 rounded-full border border-border-subtle bg-surface text-left transition-fast lg:h-auto lg:w-full lg:max-w-sm lg:px-3.5 lg:py-2',
        'hover:border-border-strong focus-visible:border-accent',
        className,
      )}
    >
      <Search className="size-4 shrink-0 text-subtle-foreground" aria-hidden />
      <span className="hidden min-w-0 flex-1 truncate text-small text-subtle-foreground lg:block">Search Recall...</span>
      <span className="hidden lg:block"><KeyboardShortcut keys={['⌘', 'K']} /></span>
    </button>
  )
}
