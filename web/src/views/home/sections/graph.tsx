import { Container } from '@/components/layout/container'
import { Reveal } from '../reveal'
import { SECTION_LEAD, SECTION_TITLE } from '../section-shell'
import { KnowledgeGraph, GRAPH_COLORS } from '../visuals/knowledge-graph'

const LEGEND = [
  { label: 'Project', color: GRAPH_COLORS.project },
  { label: 'Meeting', color: GRAPH_COLORS.meeting, hollow: true },
  { label: 'Person', color: GRAPH_COLORS.person },
  { label: 'Decision', color: GRAPH_COLORS.decision },
]

export function GraphSection() {
  return (
    <section className="relative scroll-mt-24 py-20 sm:py-28 lg:py-32">
      <Container width="page">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
          <div className="flex flex-col items-start">
            <Reveal>
              <h2 className={`${SECTION_TITLE} max-w-[14ch]`}>Notes get filed. Memory connects.</h2>
            </Reveal>
            <Reveal delay={0.06}>
              <p className={`${SECTION_LEAD} mt-5 max-w-[38ch]`}>
                Every meeting is stored as links — not a document that fades the moment it's saved.
              </p>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-8 max-w-[38ch] border-t border-[var(--l-line)] pt-6 text-[17px] leading-[1.6] text-[var(--l-paper)]">
                Ask <span className="font-semibold text-[var(--l-paper)]">"why annual billing?"</span> and Recall walks the graph
                back to the room where it was decided.
              </p>
            </Reveal>
          </div>

          <Reveal delay={0.08}>
            <div className="l-card p-4 sm:p-6">
              <KnowledgeGraph />
              <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                {LEGEND.map((l) => (
                  <li key={l.label} className="flex items-center gap-2">
                    <span
                      className="size-2.5 rounded-[2.5px]"
                      style={'hollow' in l ? { boxShadow: `inset 0 0 0 1.5px ${l.color}` } : { backgroundColor: l.color }}
                      aria-hidden
                    />
                    <span className="text-[14px] text-[var(--l-mute)]">{l.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
