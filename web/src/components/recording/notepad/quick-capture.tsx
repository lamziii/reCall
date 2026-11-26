'use client'

/**
 * Quick capture — the fastest way to write something down mid-meeting. One line, Enter adds it to
 * the notes with the meeting time, and the box stays ready for the next. Tag it as you go:
 *
 *   Tab cycles  none → Decision → Action item → Question → Important
 *   prefixes    "[] " action · "! " important · "/d " decision · a line ending "?" is a question
 *
 * Works from any surface (floating notepad, record page, PiP) because it writes straight into the
 * session's notes store, not into one editor.
 */
import { forwardRef, useImperativeHandle, useRef, useState } from 'react'
import { CornerDownLeft } from 'lucide-react'
import { useActiveSession } from '@/data/active-session/active-session-context'
import { NOTE_TAG_LABEL, formatStamp, type NoteTag } from '@/data/active-session/notes-doc'
import { parseQuickEntry } from '@/data/active-session/quick-entry'
import { cn } from '@/lib/utils'

const CYCLE: (NoteTag | null)[] = [null, 'decision', 'task', 'question', 'important']
const SHORT: Record<NoteTag, string> = { decision: 'Decision', task: 'Action', question: 'Question', important: 'Important' }

export interface QuickCaptureHandle {
  focus: () => void
}

export const QuickCapture = forwardRef<QuickCaptureHandle, { className?: string; autoFocus?: boolean }>(function QuickCapture(
  { className, autoFocus },
  ref,
) {
  const session = useActiveSession()
  const input = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState('')
  const [tag, setTag] = useState<NoteTag | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), [])

  const disabled = !session.isWritable

  function submit() {
    const entry = parseQuickEntry(value, tag)
    if (!entry.text) return
    session.addEntry(entry.text, entry.tag)
    setValue('')
    setTag(null)
    setAdded(`${entry.tag ? `${NOTE_TAG_LABEL[entry.tag]} added` : 'Added'} at ${formatStamp(session.getElapsed())}`)
    if (addedTimer.current) clearTimeout(addedTimer.current)
    addedTimer.current = setTimeout(() => setAdded(null), 1600)
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div
        className={cn(
          'flex items-center gap-2 rounded-lg border bg-surface px-2.5 transition-fast',
          'border-border focus-within:border-border-accent focus-within:ring-2 focus-within:ring-focus-ring/30',
          disabled && 'opacity-60',
        )}
      >
        {tag && (
          <button type="button" onClick={() => setTag(null)} className="recall-note-tag !mr-0 cursor-pointer" data-tag={tag} title="Clear tag">
            {SHORT[tag]}
          </button>
        )}
        <input
          ref={input}
          autoFocus={autoFocus}
          disabled={disabled}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              submit()
            } else if (e.key === 'Tab' && !e.shiftKey) {
              e.preventDefault()
              setTag((t) => CYCLE[(CYCLE.indexOf(t) + 1) % CYCLE.length]!)
            } else if (e.key === 'Tab' && e.shiftKey) {
              e.preventDefault()
              setTag((t) => CYCLE[(CYCLE.indexOf(t) - 1 + CYCLE.length) % CYCLE.length]!)
            } else if (e.key === 'Escape') {
              e.currentTarget.blur()
            }
          }}
          placeholder={disabled ? 'Notes open when recording starts' : 'Jot a note…  Enter to add · Tab to tag'}
          aria-label="Quick note"
          className="h-10 min-w-0 flex-1 bg-transparent text-small text-foreground outline-none placeholder:text-subtle-foreground"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          aria-label="Add note"
          className="focus-ring flex size-7 flex-none items-center justify-center rounded-md text-subtle-foreground transition-fast hover:bg-surface-hover hover:text-foreground disabled:opacity-40"
        >
          <CornerDownLeft className="size-3.5" />
        </button>
      </div>
      <div className="flex min-h-5 flex-wrap items-center gap-1" role="group" aria-label="Tag the next note">
        {(['decision', 'task', 'question', 'important'] as NoteTag[]).map((t) => (
          <button
            key={t}
            type="button"
            disabled={disabled}
            aria-pressed={tag === t}
            onClick={() => {
              setTag((cur) => (cur === t ? null : t))
              input.current?.focus()
            }}
            data-tag={t}
            className={cn(
              'focus-ring rounded-md px-1.5 py-0.5 text-caption transition-fast disabled:opacity-40',
              tag === t ? 'recall-note-tag !mr-0 !h-auto !py-0.5' : 'text-subtle-foreground hover:bg-surface-hover hover:text-foreground',
            )}
          >
            {SHORT[t]}
          </button>
        ))}
        <span className="ml-auto text-caption text-subtle-foreground" aria-live="polite">
          {added}
        </span>
      </div>
    </div>
  )
})
