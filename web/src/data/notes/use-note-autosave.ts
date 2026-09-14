import { useCallback, useEffect, useRef, useState } from 'react'
import { isNotesDoc, type NotesDoc } from '@/data/active-session/notes-doc'

export interface NoteDraft { title?: string; doc?: NotesDoc }
export function readNoteDraft(key: string): NoteDraft | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!value || typeof value !== 'object') return null
    const draft: NoteDraft = {}
    if ('title' in value && typeof value.title === 'string') draft.title = value.title
    if ('doc' in value && isNotesDoc(value.doc)) draft.doc = value.doc
    return Object.keys(draft).length ? draft : null
  } catch { return null }
}

/** Identity-scoped durable draft and serialized cloud saves. Mount with a key per note/account. */
export function useNoteAutosave(key: string, save: (draft: NoteDraft) => Promise<void>) {
  const [initialDraft] = useState(() => readNoteDraft(key))
  const [status, setStatus] = useState<'saved' | 'saving' | 'error'>(initialDraft ? 'error' : 'saved')
  const [localError, setLocalError] = useState(false)
  const pending = useRef<NoteDraft | null>(initialDraft)
  const inFlight = useRef<Promise<boolean> | null>(null)
  const writing = useRef<NoteDraft | null>(null)
  const localValue = useRef<string | null>(initialDraft ? JSON.stringify(initialDraft) : null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const flush = useCallback(async function flushPending(): Promise<boolean> {
    if (inFlight.current) {
      const saved = await inFlight.current
      return saved && pending.current ? flushPending() : saved
    }
    const draft = pending.current
    if (!draft) return true
    pending.current = null
    writing.current = draft
    setStatus('saving')
    const operation = (async () => {
      try {
        await save(draft)
        // Other tabs may have written a newer local recovery copy; never remove that draft.
        if (!pending.current) {
          try { if (localStorage.getItem(key) === localValue.current) localStorage.removeItem(key) } catch { /* cloud save succeeded */ }
          setStatus('saved')
          setLocalError(false)
        }
        return true
      } catch {
        pending.current = { ...draft, ...pending.current }
        try { localValue.current = JSON.stringify(pending.current); localStorage.setItem(key, localValue.current) } catch { setLocalError(true) }
        setStatus('error')
        return false
      } finally { inFlight.current = null; writing.current = null }
    })()
    inFlight.current = operation
    const saved = await operation
    return saved && pending.current ? flushPending() : saved
  }, [key, save])

  const stage = useCallback((patch: NoteDraft) => {
    pending.current = { ...pending.current, ...patch }
    // Persist the complete latest editor value synchronously, before a refresh can destroy it.
    try { localValue.current = JSON.stringify({ ...writing.current, ...pending.current }); localStorage.setItem(key, localValue.current); setLocalError(false) } catch { setLocalError(true) }
    setStatus('saving')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void flush() }, 1000)
  }, [key, flush])

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!pending.current && !inFlight.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    const onHide = () => { if (document.visibilityState === 'hidden') void flush() }
    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('visibilitychange', onHide)
      if (timer.current) clearTimeout(timer.current)
      // A recovered draft is only retried explicitly after the caller verifies the note exists.
      if (timer.current || inFlight.current) void flush()
    }
  }, [flush])
  return { initialDraft, status, localError, stage, flush }
}
