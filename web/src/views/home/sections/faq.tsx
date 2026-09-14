import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Plus } from '@/components/icons'
import { cn } from '@/lib/utils'
import { SectionShell } from '../section-shell'

const FAQS = [
  { q: 'What can I try in the beta?', a: 'Explore notes, tasks, projects, and meetings. Use a guest workspace with sample content, or create an account to start a cloud workspace.' },
  { q: 'Do the AI features work yet?', a: 'Yes — Recall AI is in Beta. Ask it about your meetings, decisions, and tasks from the sidebar, and it can transcribe and summarize recorded sessions. Responses may occasionally be incomplete, so double-check anything important.' },
  { q: 'Do I need an account or a credit card?', a: 'Neither is needed to explore. Choose Continue as Guest to try a sample workspace. Guest changes stay in your browser and do not transfer when you create an account.' },
  { q: 'Can I use Recall on my phone?', a: 'This beta is desktop-only. Open it on a computer with a window at least 1024 pixels wide. Mobile access will be considered in a future release.' },
  { q: 'Does Recall join my calls automatically?', a: 'No. Automatic meeting bots and integrations are not available in this beta. You control the recordings and notes you create.' },
]

function FaqItem({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()
  const id = `faq-${index}`
  return (
    <div className="border-b border-border">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="focus-ring flex w-full items-center justify-between gap-4 rounded-md py-5 text-left"
      >
        <span className="text-body font-medium text-foreground">{q}</span>
        <Plus
          className={cn('size-4 shrink-0 text-subtle-foreground transition-transform duration-300', open && 'rotate-45')}
          strokeWidth={1.5}
          aria-hidden
        />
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
            <p className="max-w-[60ch] pb-5 pr-8 text-body text-muted-foreground">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function FaqSection() {
  return (
    <SectionShell id="faq" eyebrow="FAQ" title="Questions, answered." width="content" align="center">
      <div className="border-t border-border text-left">
        {FAQS.map((item, i) => (
          <FaqItem key={item.q} q={item.q} a={item.a} index={i} />
        ))}
      </div>
    </SectionShell>
  )
}
