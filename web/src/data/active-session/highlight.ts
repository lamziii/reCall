/**
 * Live transcript highlighter — a fast, free, on-device first pass that marks the phrases worth
 * noticing while the meeting is still going: decisions (emerald), tasks (blue) and open questions
 * (amber). It is deliberately a guess; the AI Session Review after the meeting is the real record.
 *
 * Works on one finalized speech segment at a time (browser speech recognition rarely punctuates, so
 * it also splits on clause words). English first, with the common Albanian phrasings Recall's users
 * code-switch into. Pure: no DOM, no React — unit tested in highlight.test.ts.
 */

export type HighlightKind = 'decision' | 'task' | 'question'

export interface HighlightSpan {
  /** Character offsets into the segment text, end exclusive. */
  start: number
  end: number
  kind: HighlightKind
}

/** A piece of segment text, either plain or highlighted — ready to render in order. */
export interface TextPart {
  text: string
  kind: HighlightKind | null
}

// Phrase starters. Each match highlights from the trigger to the end of its clause.
const TASK_TRIGGERS = [
  /\bi(?:'ll| will)\b/i,
  /\bi(?:'m| am) going to\b/i,
  /\bwe(?:'ll| will) (?:need to|have to|send|share|update|set up|draft|follow up|reach out|schedule|book|prepare|review|check|write|fix|ship|look into)\b/i,
  /\b(?:can|could|would) you\b/i,
  /\b(?:please|let me)\b/i,
  /\b(?:need|needs|have|has) to\b/i,
  /\bremind (?:me|us) to\b/i,
  /\baction item\b/i,
  /\bfollow up (?:on|with)\b/i,
  // Albanian: "do ta bëj" (I'll do it), "duhet të" (must), "mund ta" (can you), "të lutem" (please)
  // (JS \b is ASCII-only, so after "ë" the boundary is written as a lookahead.)
  /\bdo t[aëe](?=[\s,.!?]|$)/i,
  /\bduhet t[ëe](?=[\s,.!?]|$)/i,
  /\bmund t[aë] (?:b[ëe]sh|d[ëe]rgosh|shikosh|kontrollosh)\b/i,
  /\bt[ëe] lutem\b/i,
]

const DECISION_TRIGGERS = [
  /\blet(?:'s| us)\b/i,
  /\bwe(?:'ve)? decided\b/i,
  /\b(?:it's|it is) decided\b/i,
  /\bwe(?:'re| are) going (?:to go )?with\b/i,
  /\bwe(?:'ll| will) go with\b/i,
  /\b(?:we )?agreed\b/i,
  /\bthe (?:plan|decision) is\b/i,
  /\bwe(?:'re| are) moving\b/i,
  /\b(?:final answer|that's final|locked in|signed off|approved)\b/i,
  // Albanian: "vendosëm" (we decided), "le të" (let's), "jemi dakord" (we agree), "u vendos" (it was decided)
  /\bvendos[ëe]m\b/i,
  /\ble t[ëe](?=[\s,.!?]|$)/i,
  /\bjemi dakord\b/i,
  /\bu vendos\b/i,
]

const QUESTION_STARTERS =
  /\b(?:what|who|when|where|why|how|which|does|do|did|is|are|can|could|should|would|will|shall|have we|has anyone|kush|[çc]far[ëe]|kur|ku|pse|si|a do|a mund|a [ëe]sht[ëe])\b/i

// Clause boundaries for speech without punctuation: end at sentence punctuation, or before a
// conjunction that starts a new clause.
const CLAUSE_END = /[.!?;]|\s(?:and then|but|so|because|although|okay|ok|alright|dhe pastaj|por|sepse)\s/i

function clauseEnd(text: string, from: number): number {
  const rest = text.slice(from)
  const m = CLAUSE_END.exec(rest)
  if (!m) return text.length
  // Keep the "?" outside the highlight (it reads better), keep other punctuation out too.
  return from + m.index
}

function trimSpan(text: string, start: number, end: number): [number, number] {
  while (start < end && /\s/.test(text[start]!)) start++
  while (end > start && /[\s,]/.test(text[end - 1]!)) end--
  return [start, end]
}

function firstMatch(text: string, patterns: RegExp[], from = 0): RegExpExecArray | null {
  let best: RegExpExecArray | null = null
  const slice = text.slice(from)
  for (const p of patterns) {
    const m = p.exec(slice)
    if (m && (best === null || m.index < best.index)) best = m
  }
  if (best) best.index += from
  return best
}

/** Finds the highlightable spans in one finalized speech segment (at most one per clause). */
export function highlightSegment(text: string): HighlightSpan[] {
  const spans: HighlightSpan[] = []
  if (!text.trim()) return spans

  // Questions first: an explicit "?" wins; otherwise a question word that opens the segment.
  const qMark = text.indexOf('?')
  if (qMark !== -1) {
    const before = text.slice(0, qMark)
    const lastBoundary = Math.max(before.lastIndexOf('.'), before.lastIndexOf('!'), before.lastIndexOf(','))
    const starter = QUESTION_STARTERS.exec(before.slice(lastBoundary + 1))
    const start = starter ? lastBoundary + 1 + starter.index : lastBoundary + 1
    const [s, e] = trimSpan(text, start, qMark)
    if (e - s >= 6) spans.push({ start: s, end: e, kind: 'question' })
  } else {
    const lead = /^\s*(?:so|and|okay|ok|um|uh|well|but)?[\s,]*/i.exec(text)?.[0].length ?? 0
    const starter = QUESTION_STARTERS.exec(text.slice(lead, lead + 24))
    if (starter && starter.index === 0) {
      const [s, e] = trimSpan(text, lead, clauseEnd(text, lead + starter[0].length))
      if (e - s >= 10) spans.push({ start: s, end: e, kind: 'question' })
    }
  }

  const taken = (pos: number) => spans.some((sp) => pos >= sp.start && pos < sp.end)

  // Then tasks and decisions, scanning left to right; a task trigger wins over a decision trigger
  // that starts at the same spot ("let me send it" is a task, "let's send it" is a decision).
  let cursor = 0
  while (cursor < text.length) {
    const task = firstMatch(text, TASK_TRIGGERS, cursor)
    const decision = firstMatch(text, DECISION_TRIGGERS, cursor)
    const pick =
      task && (!decision || task.index <= decision.index) ? { m: task, kind: 'task' as const } : decision ? { m: decision, kind: 'decision' as const } : null
    if (!pick) break
    const start = pick.m.index
    const end = clauseEnd(text, start + pick.m[0].length)
    const [s, e] = trimSpan(text, start, end)
    // Skip triggers inside an existing span, and fragments too short to mean anything.
    if (!taken(s) && e - s >= 8 && e - (s + pick.m[0].length) >= 3) spans.push({ start: s, end: e, kind: pick.kind })
    cursor = Math.max(end, start + pick.m[0].length)
  }

  return spans.sort((a, b) => a.start - b.start)
}

/** Splits text into ordered plain/highlighted parts for rendering. */
export function toParts(text: string, spans: HighlightSpan[]): TextPart[] {
  const parts: TextPart[] = []
  let at = 0
  for (const sp of spans) {
    if (sp.start > at) parts.push({ text: text.slice(at, sp.start), kind: null })
    parts.push({ text: text.slice(sp.start, sp.end), kind: sp.kind })
    at = sp.end
  }
  if (at < text.length) parts.push({ text: text.slice(at), kind: null })
  return parts
}
