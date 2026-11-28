import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Search, HelpCircle } from 'lucide-react'
import { MENTION_ICONS } from '@/components/recall/mention'
import { cn } from '@/lib/utils'

type Kind = 'decision' | 'task' | 'risk' | 'question' | 'neutral'

type Row = {
  icon: ReactNode
  kind: Kind
  title: string
  meta: string
  status?: { label: string; kind: Kind }
}

const icon = (type: keyof typeof MENTION_ICONS) => {
  const I = MENTION_ICONS[type]
  return <I className="size-4" />
}

const QUERIES: { text: string; results: Row[] }[] = [
  {
    text: 'When did we decide to redesign pricing?',
    results: [
      {
        icon: icon('decision'),
        kind: 'decision',
        title: 'Redesign the pricing page — ship at $20, annual',
        meta: 'Pricing review · Aug 12',
        status: { label: 'Approved', kind: 'decision' },
      },
      { icon: icon('session'), kind: 'neutral', title: 'Pricing review', meta: '42 min · 4 people', status: { label: 'Ready', kind: 'neutral' } },
      { icon: icon('task'), kind: 'task', title: 'Write pricing page copy', meta: 'Marcus · due Friday', status: { label: 'To do', kind: 'task' } },
    ],
  },
  {
    text: "What's blocking launch?",
    results: [
      { icon: <HelpCircle className="size-4" />, kind: 'question', title: 'Legal sign-off on the new terms?', meta: 'Raised by Priya · unresolved' },
      { icon: icon('task'), kind: 'task', title: 'SSO for enterprise sign-in', meta: 'Marcus · launch blocker', status: { label: 'Blocked', kind: 'risk' } },
      {
        icon: icon('decision'),
        kind: 'decision',
        title: 'Launch locked for the 14th',
        meta: 'Product sync · Sarah',
        status: { label: 'Approved', kind: 'decision' },
      },
    ],
  },
  {
    text: 'Everything Priya owns',
    results: [
      { icon: icon('person'), kind: 'neutral', title: 'Priya Nair · Legal', meta: '6 meetings · 3 open items' },
      { icon: icon('task'), kind: 'task', title: 'Finalize updated terms of service', meta: 'due next week', status: { label: 'In progress', kind: 'task' } },
      { icon: <HelpCircle className="size-4" />, kind: 'question', title: 'Legal sign-off on the new terms?', meta: 'Pricing review · unresolved' },
    ],
  },
]

export function SearchDemo() {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (reduce) return
    const id = setInterval(() => setActive((a) => (a + 1) % QUERIES.length), 4600)
    return () => clearInterval(id)
  }, [reduce])

  const query = QUERIES[active]

  return (
    <div className="l-card-raised overflow-hidden text-left">
      {/* Command input — query text is keyed on `active` and remounts in lockstep with the results
          below, so the two never fall out of sync (no separate AnimatePresence to drift). */}
      <div className="flex items-center gap-3 border-b border-[var(--l-line)] px-5 py-4">
        <Search className="size-[18px] shrink-0 text-[var(--l-soft)]" strokeWidth={1.75} aria-hidden />
        <div className="min-h-6 min-w-0 flex-1">
          <motion.span
            key={active}
            initial={reduce ? false : { opacity: 0, y: 3 }}
            animate={reduce ? false : { opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center text-[16px] text-[var(--l-paper)]"
          >
            <span className="truncate">{query.text}</span>
            {!reduce && <span aria-hidden className="ml-1 inline-block h-[18px] w-[3px] flex-none rounded-[1px] bg-[var(--l-blue)] motion-safe:animate-pulse" />}
          </motion.span>
        </div>
        <kbd className="hidden flex-none items-center gap-1 font-sans text-[13px] text-[var(--l-soft)] sm:flex">
          <span className="flex h-6 min-w-6 items-center justify-center rounded-[6px] bg-[var(--l-ink-4)] px-1.5 shadow-[inset_0_0_0_1px_var(--l-line-2)]">⌘</span>
          <span className="flex h-6 min-w-6 items-center justify-center rounded-[6px] bg-[var(--l-ink-4)] px-1.5 shadow-[inset_0_0_0_1px_var(--l-line-2)]">K</span>
        </kbd>
      </div>

      {/* Results — remounts on the same `active` key as the query above. */}
      <ul key={active} className="flex flex-col p-2">
        {query.results.map((r, i) => (
          <motion.li
            key={r.title}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={reduce ? false : { opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.04 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            className={cn('flex items-center gap-3.5 rounded-[12px] px-3 py-3', i === 0 && 'bg-[oklch(100%_0_0/0.05)]')}
          >
            <span
              data-kind={r.kind}
              className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[color-mix(in_oklch,var(--k)_13%,transparent)] text-[var(--k)]"
            >
              {r.icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-[var(--l-paper)]">{r.title}</p>
              <p className="truncate text-[13.5px] text-[var(--l-soft)]">{r.meta}</p>
            </div>
            {r.status && (
              <span data-kind={r.status.kind} className="hidden shrink-0 items-center gap-1.5 text-[13.5px] font-medium text-[var(--l-mute)] sm:inline-flex">
                <span aria-hidden className="size-[7px] rounded-[2px] bg-[var(--k)]" />
                {r.status.label}
              </span>
            )}
          </motion.li>
        ))}
      </ul>

      <div className="flex items-center justify-center gap-2 border-t border-[var(--l-line)] py-3">
        {QUERIES.map((q, i) => (
          <button
            key={q.text}
            type="button"
            aria-label={`Show: ${q.text}`}
            aria-current={i === active}
            onClick={() => setActive(i)}
            className="group flex h-6 items-center px-1"
          >
            <span
              className={cn(
                'l-tr block h-[7px] rounded-[2px]',
                i === active ? 'w-5 bg-[var(--l-blue)]' : 'w-[7px] bg-[var(--l-line-2)] group-hover:bg-[var(--l-soft)]',
              )}
            />
          </button>
        ))}
      </div>
    </div>
  )
}
