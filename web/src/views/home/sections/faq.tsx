import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SectionShell } from '../section-shell'

const FAQS = [
  {
    q: 'How is this different from meeting notes?',
    a: 'Notes tools hand you a summary and stop. Recall turns every meeting into structured, linked knowledge that stays searchable and compounds over time.',
  },
  {
    q: 'Which meetings does it work with?',
    a: 'In person and any video call — Zoom, Google Meet, Microsoft Teams. Recall joins, captures, and processes automatically.',
  },
  {
    q: 'Is my data used to train AI?',
    a: 'Never. Your conversations train no model, are encrypted in transit and at rest, and can be exported or deleted anytime.',
  },
  {
    q: 'Can I control who sees what?',
    a: 'Yes — roles, workspaces, and per-meeting permissions. Business plans add SSO and SCIM.',
  },
  {
    q: 'What does it cost to start?',
    a: 'Free, no card required. Paid plans add team workspaces, longer retention, and admin controls.',
  },
]

function FaqItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()
  const id = `faq-${index}`
  return (
    <div className="border-b border-[var(--l-line)]">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="group flex w-full items-center justify-between gap-6 rounded-md py-6 text-left"
      >
        <span className="l-tr text-[17px] font-medium tracking-[-0.01em] text-[var(--l-paper)] group-hover:text-white">{q}</span>
        <span
          className={cn(
            'l-tr flex size-8 flex-none items-center justify-center rounded-[8px] text-[var(--l-soft)] shadow-[inset_0_0_0_1px_var(--l-line-2)] group-hover:text-[var(--l-paper)]',
            open && 'bg-[oklch(100%_0_0/0.06)] text-[var(--l-paper)]',
          )}
        >
          <Plus className={cn('size-4 transition-transform duration-300', open && 'rotate-45')} strokeWidth={1.75} aria-hidden />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            initial={reduce ? undefined : { height: 0, opacity: 0 }}
            animate={reduce ? undefined : { height: 'auto', opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p className="max-w-[62ch] pb-6 pr-12 text-[16px] leading-[1.65] text-[var(--l-mute)]">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function FaqSection() {
  return (
    <SectionShell id="faq" title="Questions, answered." width="content" align="center">
      <div className="border-t border-[var(--l-line)] text-left">
        {FAQS.map((item, i) => (
          <FaqItem key={item.q} q={item.q} a={item.a} index={i} />
        ))}
      </div>
    </SectionShell>
  )
}
