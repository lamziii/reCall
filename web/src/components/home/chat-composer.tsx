import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowUp, FileText, Loader2, Mic, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useVoiceInput } from '@/lib/ai/use-voice-input'
import { cn } from '@/lib/utils'
import { TierMenu } from './tier-menu'

const MAX_HEIGHT = 240 // ~9 lines before the box scrolls

export interface HomeRecording {
  /** A session is being recorded (or is paused) right now. */
  live: boolean
  paused: boolean
  /** Meeting time so far, e.g. "12:04". */
  elapsedLabel: string
}

/**
 * Home's Recall AI composer. `hero` is the big box on a new chat (with "Record meeting" and
 * "Import"); `docked` sits under a conversation. Enter sends, Shift+Enter adds a line. The model
 * switch and dictation work in both.
 */
export function ChatComposer({
  variant,
  onSend,
  onStop,
  streaming,
  onRecord,
  onImport,
  recording,
  recordDisabled,
  className,
}: {
  variant: 'hero' | 'docked'
  onSend: (text: string) => void
  onStop: () => void
  streaming: boolean
  /** Omit to hide the record button (Settings → Productivity → Quick actions). */
  onRecord?: () => void
  onImport?: () => void
  recording: HomeRecording
  /** Out of recording hours this month. */
  recordDisabled?: boolean
  className?: string
}) {
  const hero = variant === 'hero'
  const [value, setValue] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const text = value.trim()

  const appendTranscript = useCallback((t: string) => {
    setValue((v) => (v ? `${v.trimEnd()} ${t}` : t))
    requestAnimationFrame(() => ref.current?.focus())
  }, [])
  const voice = useVoiceInput(appendTranscript)
  const dictating = voice.state === 'recording'
  const transcribing = voice.state === 'transcribing'

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_HEIGHT)}px`
  }, [value])

  // Land in the box with a mouse and keyboard, like opening a chat. Skipped on touch screens so the
  // on-screen keyboard doesn't cover the page.
  useEffect(() => {
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) ref.current?.focus({ preventScroll: true })
  }, [])

  const submit = () => {
    if (!text || streaming) return
    onSend(text)
    setValue('')
  }

  // A click on the box's empty space puts the caret in the text field.
  const focusField = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return
    e.preventDefault()
    ref.current?.focus()
  }

  const placeholder = dictating
    ? 'Listening… tap the mic to stop'
    : transcribing
      ? 'Transcribing…'
      : hero
        ? 'Ask about your meetings, decisions or tasks…'
        : 'Ask a follow-up…'

  const box = (
    <div
      onMouseDown={focusField}
      className={cn(
        'cursor-text rounded-xl border bg-surface transition-fast focus-within:border-border-strong',
        hero
          ? 'border-border shadow-[0_1px_2px_rgb(0_0_0/0.06),0_24px_48px_-24px_rgb(0_0_0/0.45)]'
          : 'border-border shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-16px_rgb(0_0_0/0.35)]',
      )}
    >
      <textarea
        ref={ref}
        value={value}
        rows={hero ? 3 : 1}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            submit()
          }
        }}
        placeholder={placeholder}
        aria-label="Ask Recall AI"
        className={cn(
          'block max-h-[240px] w-full resize-none bg-transparent px-4 text-body leading-relaxed text-foreground outline-none placeholder:text-subtle-foreground',
          hero ? 'pb-1 pt-4' : 'pb-0.5 pt-3',
        )}
      />

      <div onMouseDown={focusField} className="flex items-center gap-1.5 px-2.5 pb-2.5 pt-1">
        {onRecord &&
          (recording.live ? (
            <Button variant="secondary" onClick={onRecord} aria-label={`Back to your notes. ${recording.paused ? 'Paused' : 'Recording'} for ${recording.elapsedLabel}.`}>
              <span className={cn('size-2 rounded-full bg-danger', !recording.paused && 'motion-safe:animate-pulse')} aria-hidden />
              <span className="tabular-nums">
                {recording.paused ? 'Paused' : 'Recording'} {recording.elapsedLabel}
              </span>
              <span className="hidden text-muted-foreground sm:inline">· Back to notes</span>
            </Button>
          ) : (
            hero && (
              <Button variant="secondary" onClick={onRecord} disabled={recordDisabled}>
                <span className="size-2.5 rounded-full bg-danger" aria-hidden />
                Record<span className="hidden sm:inline"> meeting</span>
              </Button>
            )
          ))}
        {hero && onImport && (
          <Button variant="ghost" leftIcon={<FileText />} onClick={onImport} aria-label="Import a transcript" className="text-muted-foreground">
            <span className="hidden sm:inline">Import</span>
          </Button>
        )}

        <div className="ml-auto flex items-center gap-1">
          <TierMenu />
          {voice.supported && !streaming && (
            <button
              type="button"
              onClick={() => (dictating ? void voice.stop() : void voice.start())}
              disabled={transcribing}
              aria-label={dictating ? 'Stop dictation' : 'Dictate a question'}
              aria-pressed={dictating}
              title={voice.error ?? (dictating ? 'Stop dictation' : 'Dictate')}
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg transition-fast active:scale-95',
                dictating
                  ? 'focus-ring bg-danger text-danger-foreground hover:opacity-85'
                  : transcribing
                    ? 'cursor-default text-subtle-foreground'
                    : 'focus-ring text-subtle-foreground hover:bg-surface-hover hover:text-foreground',
              )}
            >
              {transcribing ? <Loader2 className="size-4 animate-spin" /> : dictating ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
            </button>
          )}
          {streaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop the answer"
              className="focus-ring flex size-9 shrink-0 items-center justify-center rounded-lg bg-foreground text-bg transition-fast hover:opacity-85 active:scale-95"
            >
              <Square className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!text}
              aria-label="Ask Recall AI"
              className={cn(
                'flex size-9 shrink-0 items-center justify-center rounded-lg transition-fast active:scale-95',
                text ? 'focus-ring bg-foreground text-bg hover:opacity-85' : 'cursor-not-allowed bg-surface-active text-disabled-foreground',
              )}
            >
              <ArrowUp className="size-4.5" strokeWidth={2.25} />
            </button>
          )}
        </div>
      </div>
    </div>
  )

  if (hero) return <div className={className}>{box}</div>

  return (
    <div className={cn('px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2', className)}>
      {box}
      <p className="mt-2 text-center text-caption text-subtle-foreground">Recall AI can make mistakes. Check important details against the source.</p>
    </div>
  )
}
