import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight, CalendarClock, CheckSquare, FileText, Gavel, Hourglass, ListChecks, Sparkles } from 'lucide-react'
import { Skeleton } from '@/components/feedback/skeleton'
import type { AiFocus } from '@/lib/ai/recall-ai-provider'
import type { HomeDashboardState } from '@/data/home/use-home-dashboard-data'
import { cn } from '@/lib/utils'

export interface ChatStarter {
  id: string
  icon: LucideIcon
  text: string
  meta?: string
  /** Pins the chat to one meeting so the answer reads that meeting in full. */
  focus?: AiFocus
  /** Not a question: starts a recording or opens import instead. */
  action?: 'record' | 'import'
}

const LIMIT = 4

const GENERIC: ChatStarter[] = [
  { id: 'g-commit', icon: ListChecks, text: 'What did I commit to this week?' },
  { id: 'g-waiting', icon: Hourglass, text: 'What am I waiting on?' },
  { id: 'g-decisions', icon: Gavel, text: 'What decisions were made recently?' },
]

/**
 * What a new chat on Home offers, built from the workspace's real meetings and tasks: prep for the
 * next meeting, the last one or two you had, and what's due. Falls back to general questions, and to
 * "record your first meeting" for a brand-new workspace.
 */
export function buildStarters(state: HomeDashboardState): ChatStarter[] {
  if (state.status === 'empty') {
    return [
      { id: 'first-record', icon: Sparkles, text: 'Record your first meeting', meta: 'Live transcript and notes', action: 'record' },
      { id: 'first-import', icon: FileText, text: 'Import a transcript you already have', meta: 'Paste text', action: 'import' },
      { id: 'first-ask', icon: ListChecks, text: 'What can Recall do with my meetings?' },
    ]
  }
  if (state.status !== 'success') return GENERIC.slice(0, 3)

  const { upcoming, recentSessions, followUps } = state.data
  const out: ChatStarter[] = []
  const focusOn = (id: string, title: string): AiFocus => ({ entityType: 'session', entityId: id, entityTitle: title })

  const next = upcoming[0]
  if (next) {
    out.push({ id: `prep-${next.id}`, icon: CalendarClock, text: `Prep me for “${next.title}”`, meta: `${next.dayLabel}, ${next.timeLabel}`, focus: focusOn(next.id, next.title) })
  }

  const [last, previous] = recentSessions.filter((s) => s.status === 'ready')
  const when = (s: { dayLabel: string; timeLabel: string }) => `${s.dayLabel}, ${s.timeLabel}`
  if (last) out.push({ id: `sum-${last.id}`, icon: FileText, text: `Summarize “${last.title}”`, meta: when(last), focus: focusOn(last.id, last.title) })
  if (previous) out.push({ id: `dec-${previous.id}`, icon: Gavel, text: `What did we decide in “${previous.title}”?`, meta: when(previous), focus: focusOn(previous.id, previous.title) })

  if (followUps.tasksDue > 0) {
    out.push({ id: 'due', icon: CheckSquare, text: "What's due today?", meta: `${followUps.tasksDue} task${followUps.tasksDue === 1 ? '' : 's'}` })
  }

  for (const g of GENERIC) if (out.length < LIMIT) out.push(g)
  return out.slice(0, LIMIT)
}

export function ChatStarters({
  state,
  starters,
  onPick,
  className,
}: {
  state: HomeDashboardState['status']
  starters: ChatStarter[]
  onPick: (starter: ChatStarter) => void
  className?: string
}) {
  const heading = state === 'empty' ? 'Get started' : 'Pick up where you left off'

  return (
    <section aria-label={heading} className={cn('flex flex-col gap-2.5', className)}>
      <h2 className="px-1 text-small font-medium text-muted-foreground">{heading}</h2>
      <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface">
        {state === 'loading' ? (
          <div aria-hidden className="divide-y divide-border-subtle">
            {['w-3/5', 'w-1/2', 'w-2/3'].map((w) => (
              <div key={w} className="flex items-center gap-3 px-4 py-3">
                <Skeleton className="size-8 shrink-0 rounded-lg" />
                <Skeleton className={`h-3.5 ${w}`} />
              </div>
            ))}
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {starters.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => onPick(s)}
                  className="focus-ring group flex w-full items-center gap-3 px-4 py-3 text-left transition-fast hover:bg-surface-hover focus-visible:bg-surface-hover"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-active text-muted-foreground transition-fast group-hover:text-foreground">
                    <s.icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-small text-foreground">{s.text}</span>
                  {s.meta && <span className="hidden shrink-0 text-caption tabular-nums text-subtle-foreground sm:inline">{s.meta}</span>}
                  <ArrowUpRight className="size-4 shrink-0 text-subtle-foreground opacity-0 transition-fast group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
