'use client'

/**
 * Live transcript inside the meeting notepad: what's being said, with decisions (green), action
 * items (blue) and open questions (amber) swept in as they're heard. A preview from the browser's
 * speech recognition; the review after the meeting uses the full server transcript.
 */
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { MicOff, Plus } from 'lucide-react'
import { useActiveSession } from '@/data/active-session/active-session-context'
import { toParts, type HighlightKind } from '@/data/active-session/highlight'
import { formatStamp, type NoteTag } from '@/data/active-session/notes-doc'
import { LIVE_LANG_LOCALE } from '@/data/active-session/live-transcript'
import { EXPECTED_LANGUAGE_OPTIONS } from '@/data/live/transcription-languages'
import { cn } from '@/lib/utils'

const KIND_TO_TAG: Record<HighlightKind, NoteTag> = { decision: 'decision', task: 'task', question: 'question' }
const KIND_LABEL: Record<HighlightKind, string> = { decision: 'Decision', task: 'Action item', question: 'Question' }

export function LiveTranscriptPanel({ compact = false, className }: { compact?: boolean; className?: string }) {
  const session = useActiveSession()
  const t = session.transcript
  const snap = useSyncExternalStore(t.subscribe, t.getSnapshot, t.getSnapshot)
  const scroller = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)

  useEffect(() => {
    const el = scroller.current
    if (el && pinned.current) el.scrollTop = el.scrollHeight
  }, [snap.segments.length, snap.interim])

  const highlights = snap.segments.reduce((n, s) => n + s.spans.length, 0)

  if (!snap.supported) {
    return (
      <div className={cn('flex flex-1 flex-col items-center justify-center gap-2 px-4 py-10 text-center', className)}>
        <MicOff className="size-5 text-subtle-foreground" aria-hidden />
        <p className="max-w-[30ch] text-small text-muted-foreground">
          This browser can’t show a live transcript. Recall still transcribes the full recording when you end the session.
        </p>
      </div>
    )
  }

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)}>
      {/* controls: on/off + language */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pb-2 text-caption text-subtle-foreground">
        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            className="size-3.5 accent-[var(--color-accent)]"
            checked={session.liveTranscriptEnabled}
            onChange={(e) => session.setLiveTranscriptEnabled(e.target.checked)}
          />
          Live
          {snap.listening && <span className="size-1.5 animate-pulse rounded-full bg-success" aria-hidden />}
        </label>
        <select
          aria-label="Live transcript language"
          value={snap.lang}
          onChange={(e) => t.setLang(e.target.value)}
          className="focus-ring rounded-md border border-border bg-surface px-1.5 py-0.5 text-caption text-foreground"
        >
          {EXPECTED_LANGUAGE_OPTIONS.filter((o) => LIVE_LANG_LOCALE[o.code]).map((o) => (
            <option key={o.code} value={o.code}>
              {o.label}
            </option>
          ))}
        </select>
        {highlights > 0 && <span className="ml-auto tabular-nums">{highlights} highlighted</span>}
      </div>

      {snap.error && <p className="mb-2 rounded-md bg-warning-muted px-2.5 py-1.5 text-caption text-foreground">{snap.error}</p>}

      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
        className="min-h-0 flex-1 overflow-y-auto pr-1"
        aria-live="polite"
        aria-relevant="additions"
      >
        {snap.segments.length === 0 && !snap.interim ? (
          <p className="py-8 text-center text-small text-subtle-foreground">
            {session.isPaused
              ? 'Paused — the transcript resumes with the recording.'
              : !session.liveTranscriptEnabled
                ? 'Live transcript is off.'
                : snap.listening
                  ? 'Listening… what’s said appears here.'
                  : snap.error
                    ? 'The full transcript will still be made after the meeting.'
                    : 'Starting the live transcript…'}
          </p>
        ) : (
          <ol className={cn('flex flex-col', compact ? 'gap-2.5' : 'gap-3.5')}>
            {snap.segments.map((seg) => (
              <li key={seg.id} className="group flex gap-2.5">
                <span className="w-9 flex-none pt-[3px] text-right text-caption tabular-nums text-subtle-foreground">{formatStamp(seg.at)}</span>
                <p className={cn('min-w-0 flex-1 text-muted-foreground', compact ? 'text-small leading-relaxed' : 'text-body leading-relaxed')}>
                  {toParts(seg.text, seg.spans).map((part, i) =>
                    part.kind ? (
                      <mark key={i} data-kind={part.kind} className="recall-live-mark">
                        {part.text}
                      </mark>
                    ) : (
                      <span key={i}>{part.text}</span>
                    ),
                  )}
                  {seg.spans.length > 0 && session.isWritable && (
                    <span className="ml-1.5 inline-flex translate-y-[-1px] gap-1 align-middle opacity-0 transition-fast group-hover:opacity-100 focus-within:opacity-100">
                      {seg.spans.map((sp, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => session.addEntry(seg.text.slice(sp.start, sp.end), KIND_TO_TAG[sp.kind], seg.at)}
                          className="focus-ring inline-flex items-center gap-0.5 rounded px-1 text-caption text-subtle-foreground hover:bg-surface-hover hover:text-foreground"
                          title={`Add to notes as ${KIND_LABEL[sp.kind]}`}
                        >
                          <Plus className="size-3" aria-hidden />
                          {KIND_LABEL[sp.kind]}
                        </button>
                      ))}
                    </span>
                  )}
                </p>
              </li>
            ))}
            {snap.interim && (
              <li className="flex gap-2.5">
                <span className="w-9 flex-none" />
                <p className={cn('min-w-0 flex-1 italic text-subtle-foreground', compact ? 'text-small' : 'text-body')}>{snap.interim}</p>
              </li>
            )}
          </ol>
        )}
      </div>

      <p className="pt-2 text-caption text-subtle-foreground">
        Live preview from your browser’s speech service. The full transcript is made after the meeting.
      </p>
    </div>
  )
}
