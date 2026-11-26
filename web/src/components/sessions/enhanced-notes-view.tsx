'use client'

/**
 * Enhanced notes — the user's rough meeting notes, filled in from the transcript by Recall's AI.
 * The user's own points read in full contrast; what Recall added reads quieter, so it's always clear
 * whose words are whose. Decisions / action items / questions carry their chip; times jump the
 * recording there.
 */
import { SEEK_EVENT } from '@/components/recording/blocks/note-meta'
import { formatStamp } from '@/data/active-session/notes-doc'
import type { EnhancedNotesDoc } from '@/data/live/types'
import { cn } from '@/lib/utils'

const KIND_TAG: Record<string, string | null> = { decision: 'decision', task: 'task', question: 'question', note: null }
const KIND_LABEL: Record<string, string> = { decision: 'Decision', task: 'Action', question: 'Question' }

/** Plain text of the enhanced notes, for copying into email / docs. */
export function enhancedNotesToText(doc: EnhancedNotesDoc): string {
  const parts = [doc.summary.trim()]
  for (const section of doc.sections) {
    parts.push(`\n${section.heading}`)
    for (const item of section.items) {
      const label = KIND_LABEL[item.kind] ? `${KIND_LABEL[item.kind]}: ` : ''
      parts.push(`- ${label}${item.text}`)
    }
  }
  return parts.join('\n').trim()
}

export function EnhancedNotesView({ doc }: { doc: EnhancedNotesDoc }) {
  return (
    <article className="flex flex-col gap-6">
      {doc.summary && <p className="text-body leading-relaxed text-foreground">{doc.summary}</p>}

      {doc.sections.map((section, si) => (
        <section key={si} className="flex flex-col gap-2">
          <h3 className="text-title font-semibold text-foreground">{section.heading}</h3>
          <ul className="flex flex-col gap-1.5">
            {section.items.map((item, ii) => {
              const tag = KIND_TAG[item.kind]
              return (
                <li key={ii} className="flex gap-2.5 text-body leading-relaxed">
                  <span aria-hidden className={cn('mt-[0.7em] size-1.5 flex-none rounded-[2px]', item.origin === 'user' ? 'bg-foreground' : 'bg-subtle-foreground/60')} />
                  <p className={cn('min-w-0 flex-1', item.origin === 'user' ? 'text-foreground' : 'text-muted-foreground')}>
                    {tag && (
                      <span className="recall-note-tag" data-tag={tag}>
                        {KIND_LABEL[item.kind]}
                      </span>
                    )}
                    {item.text}
                    {item.origin === 'ai' && <span className="sr-only"> (added by Recall)</span>}
                    {typeof item.ts === 'number' && (
                      <button
                        type="button"
                        className="recall-note-ts"
                        title={`Jump to ${formatStamp(item.ts)} in the recording`}
                        onClick={() => window.dispatchEvent(new CustomEvent(SEEK_EVENT, { detail: { seconds: item.ts } }))}
                      >
                        {formatStamp(item.ts)}
                      </button>
                    )}
                  </p>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </article>
  )
}
