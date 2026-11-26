'use client'

/**
 * MeetingNotepad — the one notes surface for a live meeting, in three places:
 *  - 'floating' — a window you can drag and resize anywhere over Recall (FloatingWindow)
 *  - 'pip'      — the same notepad in a Document Picture-in-Picture window, which floats over every
 *                 other app (Zoom, Meet, slides) and can be dragged anywhere on screen
 *  - 'page'     — /app/record while recording: notes and the live transcript side by side
 *
 * Every variant edits the SAME session notes store (useNotesEditor) and reads the SAME live
 * transcript, so switching surfaces mid-meeting loses nothing.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from 'react'
import { Pause, Play, Square } from 'lucide-react'
import { useActiveSession } from '@/data/active-session/active-session-context'
import { useNotesEditor } from '@/data/active-session/use-notes-editor'
import { formatStamp } from '@/data/active-session/notes-doc'
import { RichNotesEditor } from '../rich-notes-editor'
import { VoiceWaveform } from '../voice-waveform'
import { LiveTranscriptPanel } from './live-transcript-panel'
import { QuickCapture, type QuickCaptureHandle } from './quick-capture'
import { cn } from '@/lib/utils'

type Variant = 'floating' | 'pip' | 'page'
type Tab = 'notes' | 'transcript'

export interface MeetingNotepadHandle {
  focusCapture: () => void
}

/** The live session title, editable in place (Enter or blur renames the session). */
function TitleField({ className }: { className?: string }) {
  const session = useActiveSession()
  const [draft, setDraft] = useState(session.title)
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (!editing) setDraft(session.title)
  }, [session.title, editing])

  return (
    <input
      value={draft}
      onFocus={() => setEditing(true)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setEditing(false)
        if (draft.trim() && draft.trim() !== session.title) session.rename(draft)
        else setDraft(session.title)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          setDraft(session.title)
          e.currentTarget.blur()
        }
      }}
      aria-label="Session title"
      title="Rename this session"
      className={cn(
        'min-w-0 flex-1 truncate rounded-md bg-transparent px-1 -mx-1 font-semibold text-foreground outline-none transition-fast',
        'hover:bg-surface-hover focus:bg-surface-hover',
        className,
      )}
    />
  )
}

/** Rec dot + meeting time + state, in words (never colour alone). */
function StatusLine() {
  const session = useActiveSession()
  const recording = session.status === 'recording'
  const label = session.isPaused ? 'Paused' : recording ? 'Recording' : session.status === 'preparing' ? 'Starting…' : 'Saving…'
  return (
    <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
      <span className={cn('size-2 rounded-full', recording ? 'animate-pulse bg-danger' : session.isPaused ? 'bg-warning' : 'bg-subtle-foreground')} aria-hidden />
      <span className="tabular-nums text-foreground">{formatStamp(session.elapsedSeconds)}</span>
      <span>{label}</span>
    </span>
  )
}

function Tabs({ tab, onChange, highlightCount }: { tab: Tab; onChange: (t: Tab) => void; highlightCount: number }) {
  const item = (t: Tab, label: ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => onChange(t)}
      className={cn(
        'focus-ring rounded-md px-2.5 py-1 text-caption font-medium transition-fast',
        tab === t ? 'bg-surface-active text-foreground' : 'text-subtle-foreground hover:text-foreground',
      )}
    >
      {label}
    </button>
  )
  return (
    <div role="tablist" aria-label="Notepad view" className="flex items-center gap-1">
      {item('notes', 'Notes')}
      {item(
        'transcript',
        <span className="inline-flex items-center gap-1.5">
          Transcript
          {highlightCount > 0 && <span className="rounded bg-accent-muted px-1 tabular-nums text-accent">{highlightCount}</span>}
        </span>,
      )}
    </div>
  )
}

function useHighlightCount() {
  const { transcript } = useActiveSession()
  const [n, setN] = useState(() => transcript.getSnapshot().segments.reduce((a, s) => a + s.spans.length, 0))
  useEffect(
    () =>
      transcript.subscribe(() => {
        setN(transcript.getSnapshot().segments.reduce((a, s) => a + s.spans.length, 0))
      }),
    [transcript],
  )
  return n
}

export interface MeetingNotepadProps {
  variant: Variant
  /** Extra header controls (floating: pop out / open page / minimise). */
  headerActions?: ReactNode
  /** Header drag handle props (floating only). */
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>
  className?: string
}

export const MeetingNotepad = forwardRef<MeetingNotepadHandle, MeetingNotepadProps>(function MeetingNotepad(
  { variant, headerActions, dragHandleProps, className },
  ref,
) {
  const session = useActiveSession()
  const notes = useNotesEditor()
  const capture = useRef<QuickCaptureHandle>(null)
  const [tab, setTab] = useState<Tab>('notes')
  const highlightCount = useHighlightCount()
  const compact = variant !== 'page'

  useImperativeHandle(ref, () => ({
    focusCapture: () => {
      setTab('notes')
      requestAnimationFrame(() => capture.current?.focus())
    },
  }))

  const editor = (
    <RichNotesEditor
      key={notes.sessionId ?? 'none'}
      initialDoc={notes.initialDoc}
      getDoc={notes.getDoc}
      subscribe={notes.subscribe}
      onChange={notes.onChange}
      onBlur={notes.onBlur}
      onMarkMoment={notes.onMarkMoment}
      getElapsed={session.isWritable ? session.getElapsed : undefined}
      openFullHref={compact && notes.sessionId ? `/app/notes/session/${notes.sessionId}` : undefined}
      options={notes.editorOptions}
      autofocus={variant === 'page'}
      compact={compact}
      placeholder={compact ? 'Type notes…   /  for blocks · ⌘⇧1–4 to tag a line' : 'Write anything you want Recall to remember…   /  for blocks · ⌘⇧1–4 to tag a line'}
      className={cn(compact ? 'min-h-0 flex-1 overflow-y-auto px-4 pt-1' : 'recall-notes-roomy flex-1')}
    />
  )

  // ---- page: notes (with quick capture on top) beside the live transcript ----
  if (variant === 'page') {
    return (
      <div className={cn('mx-auto grid w-full max-w-6xl flex-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]', className)}>
        <div className="flex min-w-0 flex-col">
          <div className="mb-4 flex items-center gap-3">
            <TitleField className="text-h3" />
            <span className="text-caption text-subtle-foreground" aria-live="polite">
              {notes.saveLabel}
            </span>
          </div>
          <div className="mb-3 flex items-center gap-3">
            <StatusLine />
          </div>
          <QuickCapture ref={capture} className="mb-5" />
          {editor}
        </div>
        <aside className="hidden min-h-0 flex-col lg:flex lg:sticky lg:top-4 lg:max-h-[calc(100dvh-9rem)]" aria-label="Live transcript">
          <h2 className="mb-2 text-small font-semibold text-foreground">Live transcript</h2>
          <LiveTranscriptPanel />
        </aside>
      </div>
    )
  }

  // ---- floating / pip: compact window ----
  return (
    <div className={cn('flex h-full min-h-0 flex-col bg-surface-raised text-foreground', className)}>
      <div {...dragHandleProps} className={cn('flex flex-col gap-1.5 border-b border-border-subtle px-4 pb-2.5 pt-3', dragHandleProps?.className)}>
        <div className="flex items-center gap-2">
          <TitleField className="text-small" />
          {headerActions}
        </div>
        <div className="flex items-center justify-between gap-2">
          <StatusLine />
          <span className="text-caption text-subtle-foreground" aria-live="polite">
            {notes.saveLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center px-3 pt-2">
        <Tabs tab={tab} onChange={setTab} highlightCount={highlightCount} />
      </div>

      {tab === 'notes' ? (
        editor
      ) : (
        <div className="flex min-h-0 flex-1 flex-col px-4 pt-2">
          <LiveTranscriptPanel compact />
        </div>
      )}

      <div className="border-t border-border-subtle px-3 pb-3 pt-2.5">
        <QuickCapture ref={capture} autoFocus={variant === 'pip'} />
        {variant === 'pip' && <PipControls />}
      </div>
    </div>
  )
})

/** In the PiP window the app's recording bar isn't visible, so it carries its own controls. */
function PipControls() {
  const session = useActiveSession()
  const [ending, setEnding] = useState(false)
  const recording = session.status === 'recording'
  return (
    <div className="mt-2.5 flex items-center gap-2">
      <VoiceWaveform analyser={session.analyser} active={recording} barCount={16} className="h-6 flex-1" />
      <button
        type="button"
        onClick={() => (session.isPaused ? session.resume() : session.pause())}
        disabled={!session.isWritable}
        aria-label={session.isPaused ? 'Resume recording' : 'Pause recording'}
        className="focus-ring flex size-8 items-center justify-center rounded-full border border-border text-foreground transition-fast hover:bg-surface-hover disabled:opacity-50"
      >
        {session.isPaused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
      </button>
      <button
        type="button"
        onClick={async () => {
          if (ending) return
          setEnding(true)
          await session.end()
        }}
        disabled={ending || !session.isWritable}
        className="focus-ring flex items-center gap-1.5 rounded-full bg-danger px-3 py-1.5 text-caption font-medium text-white transition-fast hover:opacity-90 disabled:opacity-60"
      >
        <Square className="size-3 fill-current" />
        End
      </button>
    </div>
  )
}
