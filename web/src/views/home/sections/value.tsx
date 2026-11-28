import { CheckSquare, FileText, FolderKanban, GitBranch, HelpCircle, User, Video } from 'lucide-react'
import { Container } from '@/components/layout/container'
import { Reveal, Stagger, RevealItem } from '../reveal'
import { SECTION_LEAD } from '../section-shell'

// Decisions, tasks and questions carry their semantic colour everywhere on the page; the rest of
// what Recall remembers stays neutral.
const OBJECTS = [
  { icon: Video, label: 'Sessions', kind: 'neutral' },
  { icon: GitBranch, label: 'Decisions', kind: 'decision' },
  { icon: CheckSquare, label: 'Tasks', kind: 'task' },
  { icon: HelpCircle, label: 'Questions', kind: 'question' },
  { icon: FolderKanban, label: 'Projects', kind: 'neutral' },
  { icon: User, label: 'People', kind: 'neutral' },
  { icon: FileText, label: 'Documents', kind: 'neutral' },
] as const

export function ValueSection() {
  return (
    <section className="relative scroll-mt-24 py-20 sm:py-28 lg:py-32">
      <Container width="page">
        <div className="mx-auto max-w-3xl text-center">
          <Reveal>
            <h2 className="text-balance text-[clamp(2.25rem,1.3rem+3.2vw,4rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-[var(--l-paper)]">
              Not a notes app.
              <br />
              <span className="text-[oklch(98%_0.001_260/0.5)]">Your organization's memory.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className={`${SECTION_LEAD} mx-auto mt-6 max-w-[38ch]`}>
              Every conversation becomes connected knowledge — and it compounds with each one.
            </p>
          </Reveal>
        </div>

        <Stagger className="mx-auto mt-14 flex max-w-3xl flex-wrap items-center justify-center gap-2.5" amount={0.4}>
          {OBJECTS.map((o) => (
            <RevealItem key={o.label}>
              <span
                data-kind={o.kind}
                className="inline-flex h-11 items-center gap-2.5 rounded-[var(--l-r-btn)] bg-[var(--l-ink-2)] pl-3 pr-4 text-[15px] font-medium text-[var(--l-paper)] shadow-[inset_0_0_0_1px_var(--l-line)]"
              >
                <o.icon aria-hidden strokeWidth={1.75} className="size-[18px] text-[var(--k)]" />
                {o.label}
              </span>
            </RevealItem>
          ))}
        </Stagger>
      </Container>
    </section>
  )
}
