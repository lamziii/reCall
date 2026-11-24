import { motion, useReducedMotion } from 'framer-motion'

type NodeType = 'project' | 'meeting' | 'person' | 'decision'

interface GraphNode {
  id: string
  label: string
  type: NodeType
  x: number
  y: number
}

// Hand-placed layout — a "Pricing" project at the centre, with the meetings,
// people, and decisions that feed into it orbiting around it.
const NODES: GraphNode[] = [
  { id: 'pricing', label: 'Pricing', type: 'project', x: 300, y: 210 },
  { id: 'm1', label: 'Product sync', type: 'meeting', x: 108, y: 96 },
  { id: 'm2', label: 'Pricing review', type: 'meeting', x: 486, y: 120 },
  { id: 'm3', label: 'GTM standup', type: 'meeting', x: 150, y: 330 },
  { id: 'sarah', label: 'Sarah', type: 'person', x: 470, y: 300 },
  { id: 'marcus', label: 'Marcus', type: 'person', x: 300, y: 44 },
  { id: 'd1', label: '$20 Pro tier', type: 'decision', x: 96, y: 210 },
  { id: 'd2', label: 'Annual only', type: 'decision', x: 512, y: 224 },
]

const EDGES: [string, string][] = [
  ['pricing', 'm1'],
  ['pricing', 'm2'],
  ['pricing', 'm3'],
  ['pricing', 'sarah'],
  ['pricing', 'marcus'],
  ['pricing', 'd1'],
  ['pricing', 'd2'],
  ['m2', 'sarah'],
  ['m2', 'd2'],
  ['m1', 'd1'],
  ['m1', 'marcus'],
]

/** Decision = emerald (its semantic colour); projects, meetings and people stay neutral. */
export const GRAPH_COLORS: Record<NodeType, string> = {
  project: 'var(--l-paper)',
  meeting: 'oklch(80% 0.006 260)',
  person: 'var(--l-soft)',
  decision: 'var(--l-emerald)',
}

/** A small pool of pixel light under the remembered thing: a 5×5 patch of squares, brightest at its heart. */
const POOL = Array.from({ length: 25 }, (_, i) => {
  const dx = (i % 5) - 2
  const dy = Math.floor(i / 5) - 2
  const d = Math.hypot(dx, dy)
  return { dx, dy, a: Math.max(0, 1 - d / 3.1) }
}).filter((s) => s.a > 0.05 && (s.dx !== 0 || s.dy !== 0))

/** Nodes are squares of the page's grid: the project is the biggest, everything else one size. */
const SIZE: Record<NodeType, number> = { project: 18, meeting: 11, person: 11, decision: 11 }

const byId = (id: string) => NODES.find((n) => n.id === id)!

export function KnowledgeGraph() {
  const reduce = useReducedMotion()
  return (
    <svg
      viewBox="0 0 600 420"
      className="h-auto w-full"
      role="img"
      aria-label="Knowledge graph: a Pricing project linked to the meetings, people, and decisions that shaped it."
    >
      <g stroke="var(--l-line-2)" strokeWidth={1.25}>
        {EDGES.map(([a, b], i) => {
          const from = byId(a)
          const to = byId(b)
          return (
            <motion.line
              key={`${a}-${b}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              initial={reduce ? undefined : { pathLength: 0, opacity: 0 }}
              whileInView={reduce ? undefined : { pathLength: 1, opacity: 1 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.8, delay: 0.1 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
            />
          )
        })}
      </g>

      {NODES.map((n, i) => {
        const s = SIZE[n.type]
        const color = GRAPH_COLORS[n.type]
        const isCenter = n.type === 'project'
        return (
          <motion.g
            key={n.id}
            initial={reduce ? undefined : { opacity: 0, scale: 0.6 }}
            whileInView={reduce ? undefined : { opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5, delay: 0.2 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: `${n.x}px ${n.y}px` }}
          >
            {isCenter &&
              POOL.map((p) => (
                <rect
                  key={`${p.dx}:${p.dy}`}
                  x={n.x + p.dx * 17 - 5}
                  y={n.y + p.dy * 17 - 5}
                  width={10}
                  height={10}
                  rx={2.5}
                  fill="rgb(118,164,250)"
                  opacity={(p.a * 0.55).toFixed(2)}
                />
              ))}
            <rect x={n.x - s / 2 - 4} y={n.y - s / 2 - 4} width={s + 8} height={s + 8} rx={isCenter ? 6 : 4.5} fill="var(--l-ink-2)" />
            {/* Meetings are hollow squares, so they never read as the (solid) project or people. */}
            {n.type === 'meeting' ? (
              <rect x={n.x - s / 2 + 0.875} y={n.y - s / 2 + 0.875} width={s - 1.75} height={s - 1.75} rx={2.5} fill="none" stroke={color} strokeWidth={1.75} />
            ) : (
              <rect x={n.x - s / 2} y={n.y - s / 2} width={s} height={s} rx={isCenter ? 4.5 : 3} fill={color} />
            )}
            <text
              x={n.x}
              y={n.y + s / 2 + 18}
              textAnchor="middle"
              fontSize={isCenter ? 14 : 13}
              fontWeight={isCenter ? 600 : 500}
              fill={isCenter ? 'var(--l-paper)' : 'var(--l-mute)'}
              fontFamily="var(--font-sans)"
            >
              {n.label}
            </text>
          </motion.g>
        )
      })}
    </svg>
  )
}
