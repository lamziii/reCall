import { AudioLines, Sparkles, Network } from 'lucide-react'
import { SectionShell } from '../section-shell'
import { Stagger, RevealItem } from '../reveal'

const STEPS = [
  { icon: AudioLines, title: 'Record', body: 'Join any meeting — in person or on a call.' },
  { icon: Sparkles, title: 'Understand', body: 'AI lifts out decisions, tasks, and open questions.' },
  { icon: Network, title: 'Remember', body: 'Each one links to its people and projects, for good.' },
]

/** A short run of squares handing the light from one step to the next. */
function Trail() {
  return (
    <span aria-hidden className="hidden flex-1 items-center gap-[6px] px-4 md:flex">
      {[0.55, 0.42, 0.3, 0.2, 0.12, 0.07].map((a) => (
        <span key={a} className="size-[7px] rounded-[2px] bg-[var(--l-blue)]" style={{ opacity: a }} />
      ))}
    </span>
  )
}

export function PipelineSection() {
  return (
    <SectionShell
      id="how"
      title="Talk. Recall does the rest."
      description="Three steps, fully automatic, after every conversation."
    >
      <Stagger className="grid gap-10 border-t border-[var(--l-line)] pt-10 md:grid-cols-3 md:gap-0">
        {STEPS.map((s, i) => (
          <RevealItem key={s.title}>
            <div className="flex flex-col gap-5 md:pr-8">
              <div className="flex items-center">
                <span className="flex size-12 flex-none items-center justify-center rounded-[var(--l-r-btn)] bg-[var(--l-ink-3)] text-[var(--l-paper)] shadow-[inset_0_0_0_1px_var(--l-line-2)]">
                  <s.icon className="size-5" strokeWidth={1.6} aria-hidden />
                </span>
                {i < STEPS.length - 1 && <Trail />}
              </div>
              <div className="flex flex-col gap-2">
                <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--l-paper)]">{s.title}</h3>
                <p className="max-w-[28ch] text-[16px] leading-[1.55] text-[var(--l-mute)]">{s.body}</p>
              </div>
            </div>
          </RevealItem>
        ))}
      </Stagger>
    </SectionShell>
  )
}
