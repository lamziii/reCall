import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { CalendarClock } from 'lucide-react'
import { formatRecallDate } from '@/settings/format'
import { cn } from '@/lib/utils'
import { Chip } from '@/views/public/ui'
import { PixelPool } from '@/views/public/pixel/pixel-pool'
import { SectionShell } from '../section-shell'
import { Reveal } from '../reveal'
import { useDemoTimeline } from '../demos/use-demo-timeline'
import { DEMO_TRANSCRIPT, DEMO_FRIDAY, DEMO_PEOPLE } from '../demos/demo-data'

const EASE = [0.16, 1, 0.3, 1] as const
const DURATION = 6600

// Each knowledge object appears just after the sentence that produced it — so you watch the meeting
// come apart, line by line, into the same objects you work with in the app.
const KNOWLEDGE_AT = { decision: 2500, task: 2900, question: 4300 }

const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)

/** A status word with a small square in its kind's colour. */
function Status({ kind, children }: { kind: 'decision' | 'task' | 'neutral'; children: ReactNode }) {
  return (
    <span data-kind={kind} className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--l-mute)]">
      <span aria-hidden className="size-[7px] rounded-[2px] bg-[var(--k)]" />
      {children}
    </span>
  )
}

function KnowledgeCard({ children }: { children: ReactNode }) {
  return <div className="l-card-raised flex flex-col gap-3.5 p-5">{children}</div>
}

function Meta({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[var(--l-line)] pt-3.5 text-[14px] text-[var(--l-mute)]">{children}</div>
}

export function ExtractionSection() {
  const { ref, elapsed, reduced } = useDemoTimeline({ duration: DURATION })
  const firedLines = DEMO_TRANSCRIPT.filter((l) => elapsed >= l.at)
  const shown = (at: number) => elapsed >= at

  // A card still waiting for its sentence stays opaque (the light behind must not show through it),
  // just dimmed and desaturated until it lands.
  const appear = (visible: boolean, delay = 0) =>
    reduced || !visible
      ? {
          animate: { opacity: 1, y: 0, filter: visible ? 'blur(0px) brightness(1) saturate(1)' : 'blur(0px) brightness(0.42) saturate(0)' },
          transition: { duration: 0.2 },
        }
      : {
          initial: { opacity: 0, y: 10, filter: 'blur(6px) brightness(1) saturate(1)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px) brightness(1) saturate(1)' },
          transition: { duration: 0.45, ease: EASE, delay },
        }

  return (
    <SectionShell
      title="One conversation, quietly taken apart."
      description="Recall reads the meeting and lifts out what matters — as the same objects you work with everywhere else."
    >
      <div ref={ref} className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
        {/* Source transcript — lines stream in */}
        <Reveal>
          <div className="l-card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--l-line)] px-5 py-4">
              <span className="flex items-center gap-2.5 text-[14px] font-medium text-[var(--l-mute)]">
                <span aria-hidden className="size-2 rounded-[2px] bg-[var(--l-rose)] motion-safe:animate-pulse" />
                Product Launch Review · transcript
              </span>
              <span className="l-num text-[14px] text-[var(--l-soft)]">00:31</span>
            </div>
            <div className="flex min-h-[248px] flex-col gap-5 p-5">
              {firedLines.map((line) => (
                <motion.div key={line.time} {...appear(true)} className="flex gap-4">
                  <span className={cn('l-num w-11 flex-none pt-px text-[13.5px]', line.accent ? 'text-[var(--l-blue)]' : 'text-[var(--l-dim)]')}>{line.time}</span>
                  <div className="min-w-0">
                    <span className="text-[14.5px] font-semibold text-[var(--l-paper)]">{line.speaker}</span>
                    <p className={cn('mt-0.5 text-[15.5px] leading-[1.5]', line.accent ? 'text-[var(--l-paper)]' : 'text-[var(--l-mute)]')}>{line.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Extracted product objects — each lands as its sentence is spoken, in a pool of light */}
        <div className="relative isolate">
          {/* The light gathers to the right of and below the cards, where the knowledge lands. */}
          <PixelPool span={1.4} strength={1} className="absolute -bottom-24 -right-40 left-[30%] top-[30%] -z-10 h-[calc(70%+6rem)] w-[calc(70%+10rem)] max-lg:hidden" />
          <div className="flex flex-col gap-3">
            <motion.div key={`d-${shown(KNOWLEDGE_AT.decision)}`} {...appear(shown(KNOWLEDGE_AT.decision))}>
              <KnowledgeCard>
                <div className="flex items-center justify-between gap-3">
                  <Chip kind="decision">Decision</Chip>
                  <Status kind="decision">Approved</Status>
                </div>
                <p className="text-[17px] font-medium tracking-[-0.01em] text-[var(--l-paper)]">Launch moves to September 18.</p>
                <Meta>
                  <span>
                    <span className="l-num font-medium text-[var(--l-paper)]">96%</span> confidence
                  </span>
                  <span>Public Launch</span>
                </Meta>
              </KnowledgeCard>
            </motion.div>

            <motion.div key={`t-${shown(KNOWLEDGE_AT.task)}`} {...appear(shown(KNOWLEDGE_AT.task))}>
              <KnowledgeCard>
                <div className="flex items-center justify-between gap-3">
                  <Chip kind="task">Task</Chip>
                  <Status kind="neutral">To do</Status>
                </div>
                <p className="text-[17px] font-medium tracking-[-0.01em] text-[var(--l-paper)]">Update the release plan</p>
                <Meta>
                  <span className="inline-flex items-center gap-2">
                    <span aria-hidden className="flex size-6 items-center justify-center rounded-[6px] bg-[var(--l-ink-4)] text-[11px] font-semibold text-[var(--l-paper)]">
                      {initials(DEMO_PEOPLE.daniel)}
                    </span>
                    {DEMO_PEOPLE.daniel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock aria-hidden className="size-3.5" />
                    Due {formatRecallDate(DEMO_FRIDAY, { withYear: false })}
                  </span>
                  <span>High priority</span>
                </Meta>
              </KnowledgeCard>
            </motion.div>

            <motion.div key={`q-${shown(KNOWLEDGE_AT.question)}`} {...appear(shown(KNOWLEDGE_AT.question))}>
              <KnowledgeCard>
                <Chip kind="risk">Risk</Chip>
                <p className="text-[17px] font-medium tracking-[-0.01em] text-[var(--l-paper)]">Migration window is the open risk.</p>
                <Meta>
                  <span>Raised by {DEMO_PEOPLE.maya} · linked to</span>
                  <Chip kind="neutral">Public Launch</Chip>
                </Meta>
              </KnowledgeCard>
            </motion.div>
          </div>
        </div>
      </div>
    </SectionShell>
  )
}
