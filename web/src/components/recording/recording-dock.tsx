'use client'

/**
 * Global recording bar + floating notepad — rendered by the app layout (NOT any page) so it stays
 * visible and in sync while the user moves around Recall during a meeting.
 *
 *  - The bar (bottom centre): live dot · time · waveform · Notes · pause/resume · pop out · End.
 *  - The notepad (FloatingWindow + MeetingNotepad): a window you can drag and resize anywhere,
 *    with notes, the live transcript and quick capture. Opens by default when a session starts
 *    (except on /app/record, which already is the notepad), and remembers being closed.
 *
 * Keyboard (while a session is live): Alt+N opens the notepad and focuses quick capture;
 * Ctrl/Cmd+Shift+P pops the notepad out over other apps.
 */
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Maximize2, Minus, NotebookPen, Pause, PictureInPicture2, Play, Square } from 'lucide-react'
import { useActiveSession } from '@/data/active-session/active-session-context'
import { usePipCompanion } from '@/data/active-session/pip-companion'
import { formatStamp } from '@/data/active-session/notes-doc'
import { VoiceWaveform } from './voice-waveform'
import { FloatingWindow } from './notepad/floating-window'
import { MeetingNotepad, type MeetingNotepadHandle } from './notepad/meeting-notepad'
import { cn } from '@/lib/utils'

const OPEN_KEY = 'recall:notepad-open'

function loadOpen(): boolean {
  try {
    return window.localStorage.getItem(OPEN_KEY) !== 'closed'
  } catch {
    return true
  }
}

function IconButton({ label, onClick, disabled, children, className }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'focus-ring flex size-8 items-center justify-center rounded-full text-subtle-foreground transition-fast hover:bg-surface-hover hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function RecordingDock() {
  const session = useActiveSession()
  const pip = usePipCompanion()
  const router = useRouter()
  const pathname = usePathname()
  const [ending, setEnding] = useState(false)
  const [open, setOpenState] = useState(loadOpen)
  const notepad = useRef<MeetingNotepadHandle>(null)
  const onRecordPage = pathname === '/app/record'

  const setOpen = (next: boolean) => {
    setOpenState(next)
    try {
      window.localStorage.setItem(OPEN_KEY, next ? 'open' : 'closed')
    } catch {
      /* storage unavailable */
    }
  }

  // Keyboard: Alt+N → notepad + quick capture (or the record page's capture); Mod+Shift+P → pop out.
  useEffect(() => {
    if (!session.isActive) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.metaKey && !e.ctrlKey && (e.code === 'KeyN')) {
        e.preventDefault()
        if (onRecordPage) {
          ;(document.querySelector('[aria-label="Quick note"]') as HTMLInputElement | null)?.focus()
          return
        }
        setOpen(true)
        requestAnimationFrame(() => notepad.current?.focusCapture())
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (e.key === 'P' || e.key === 'p') && pip.supported && !pip.isOpen) {
        e.preventDefault()
        void pip.open()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session.isActive, pip, onRecordPage])

  // Reset the "ending" latch for the next session.
  useEffect(() => {
    if (!session.isActive) setEnding(false)
  }, [session.isActive])

  if (!session.isActive) return null

  const recording = session.status === 'recording'
  const busyLabel =
    session.status === 'stopping' || session.status === 'uploading' || session.status === 'processing'
      ? 'Saving…'
      : session.status === 'preparing'
        ? 'Starting…'
        : session.isPaused
          ? 'Paused'
          : 'Recording'
  // The notepad floats unless the record page (already the notepad) or the PiP window shows it.
  const showFloating = open && !onRecordPage && !pip.isOpen

  async function handleEnd() {
    if (ending) return
    setEnding(true)
    await session.end()
  }

  return (
    <>
      {showFloating && (
        <FloatingWindow label="Meeting notepad">
          {({ dragHandleProps }) => (
            <MeetingNotepad
              ref={notepad}
              variant="floating"
              dragHandleProps={dragHandleProps}
              headerActions={
                <div className="-mr-2 flex items-center">
                  <IconButton label={pip.supported ? 'Pop out over other apps (⌘/Ctrl+Shift+P)' : 'Pop out needs Chrome or Edge'} onClick={() => void pip.open()} disabled={!pip.supported}>
                    <PictureInPicture2 className="size-3.5" />
                  </IconButton>
                  <IconButton label="Open full notes page" onClick={() => router.push('/app/record')}>
                    <Maximize2 className="size-3.5" />
                  </IconButton>
                  <IconButton label="Minimise notepad (Alt+N reopens)" onClick={() => setOpen(false)}>
                    <Minus className="size-4" />
                  </IconButton>
                </div>
              }
            />
          )}
        </FloatingWindow>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto flex items-center gap-2 rounded-full border border-border bg-surface-raised/95 py-1.5 pl-4 pr-1.5 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-surface-raised/80"
        >
          <div className="flex items-center gap-2">
            <span
              className={cn('size-2 rounded-full', recording ? 'animate-pulse bg-danger' : session.isPaused ? 'bg-warning' : 'bg-subtle-foreground')}
              aria-hidden
            />
            <span className="text-small font-medium tabular-nums text-foreground">{formatStamp(session.elapsedSeconds)}</span>
            <span className="hidden text-caption text-subtle-foreground sm:inline">{busyLabel}</span>
          </div>

          <VoiceWaveform analyser={session.analyser} active={recording} barCount={20} className="mx-1 w-24 sm:w-32" />

          {!onRecordPage && (
            <button
              type="button"
              onClick={() => {
                if (pip.isOpen) return
                const next = !showFloating
                setOpen(next)
                if (next) requestAnimationFrame(() => notepad.current?.focusCapture())
              }}
              aria-pressed={showFloating}
              title={pip.isOpen ? 'The notepad is popped out' : 'Notes (Alt+N)'}
              className={cn(
                'focus-ring flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-caption font-medium transition-fast',
                showFloating ? 'bg-surface-active text-foreground' : 'text-subtle-foreground hover:bg-surface-hover hover:text-foreground',
              )}
            >
              <NotebookPen className="size-3.5" />
              Notes
            </button>
          )}

          <IconButton
            label={session.isPaused ? 'Resume recording' : 'Pause recording'}
            onClick={() => (session.isPaused ? session.resume() : session.pause())}
            disabled={!session.isWritable || ending}
          >
            {session.isPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </IconButton>

          <IconButton
            label={pip.supported ? 'Pop out over other apps (⌘/Ctrl+Shift+P)' : 'Pop out needs Chrome or Edge'}
            onClick={() => void pip.open()}
            disabled={!pip.supported || pip.isOpen}
          >
            <PictureInPicture2 className="size-4" />
          </IconButton>

          <button
            type="button"
            onClick={handleEnd}
            disabled={ending || !session.isWritable}
            aria-label="End session"
            className="focus-ring ml-0.5 flex items-center gap-1.5 rounded-full bg-danger px-3 py-1.5 text-small font-medium text-white transition-fast hover:opacity-90 disabled:opacity-60"
          >
            <Square className="size-3.5 fill-current" />
            End
          </button>
        </div>
      </div>
    </>
  )
}
