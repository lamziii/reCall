'use client'

/**
 * Notes tab for the completed Session Review. Shows the user's OWN notebook captured during the live
 * meeting, now with the SAME rich block editor (RichNotesEditor), still editable afterward.
 *
 * ONE source of truth: reads/writes the exact `sessions/{id}.user_notes.{authorId}` field the Active
 * Session / dock / PiP wrote — via saveSessionNote. Legacy plain-text notes render correctly
 * (migration-on-read via toNotesDoc). Existing 'moment' marks are preserved on edit.
 */
import { useMemo, useRef, useState } from 'react'
import { Copy, Flag, Sparkles } from 'lucide-react'
import { Small } from '@/components/typography'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/feedback'
import { ModelTierPicker } from '@/components/ai/model-tier-picker'
import { EnhancedNotesView, enhancedNotesToText } from './enhanced-notes-view'
import { DEFAULT_TIER, isModelTier, type ModelTier } from '@/data/ai/model-tiers'
import { EnhanceNotesError, requestEnhancedNotes } from '@/lib/firebase/functions'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth/auth-context'
import { RichNotesEditor } from '@/components/recording/rich-notes-editor'
import { saveSessionNote } from '@/data/active-session/notes-store'
import { toNotesDoc, type NotesDoc } from '@/data/active-session/notes-doc'
import { useNotesEditorOptions } from '@/data/notes/use-notes-editor-options'
import { useRecallPreferences } from '@/settings/settings-context'
import type { EnhancedNotesDoc, SessionUserNoteDoc } from '@/data/live/types'

const SAVE_DEBOUNCE_MS = 1500

function fmt(total: number): string {
  const m = Math.floor(total / 60)
  const s = Math.floor(total % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function SessionNotesTab({
  sessionId,
  workspaceId,
  userNotes,
  enhancedNotes,
}: {
  sessionId: string
  workspaceId: string
  userNotes: Record<string, SessionUserNoteDoc> | undefined
  enhancedNotes?: Record<string, EnhancedNotesDoc> | undefined
}) {
  const { user } = useAuth()
  const authorId = user?.id ?? 'unknown'
  const note = userNotes?.[authorId]
  const editorOptions = useNotesEditorOptions()
  const { preferences } = useRecallPreferences()

  // Seed once (migration-on-read: legacy plain-text → doc). Marks preserved on save.
  const initialDoc = useMemo(() => toNotesDoc(note), [sessionId]) // eslint-disable-line react-hooks/exhaustive-deps
  const marksRef = useRef(note?.marks ?? [])
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pending = useRef<{ doc: NotesDoc; plainText: string } | null>(null)

  // Enhance notes (AI): runs on the chosen tier, result arrives via the session listener.
  const enhanced = enhancedNotes?.[authorId]
  const [view, setView] = useState<'mine' | 'enhanced'>(enhanced ? 'enhanced' : 'mine')
  const [tier, setTier] = useState<ModelTier>(isModelTier(preferences.ai.modelTier) ? preferences.ai.modelTier : DEFAULT_TIER)
  const [enhancing, setEnhancing] = useState(false)
  const [enhanceError, setEnhanceError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  async function persist(doc: NotesDoc, plainText: string) {
    setSaveState('saving')
    try {
      await saveSessionNote(sessionId, {
        content: plainText,
        doc,
        marks: marksRef.current, // preserve line + moment marks
        authorId,
        workspaceId,
        updatedAtMs: Date.now(),
      })
      setSaveState('saved')
    } catch {
      setSaveState('idle')
    }
  }

  function handleChange(doc: NotesDoc, plainText: string) {
    setSaveState('saving')
    pending.current = { doc, plainText }
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      timer.current = null
      void persist(doc, plainText)
    }, SAVE_DEBOUNCE_MS)
  }

  const moments = (marksRef.current ?? [])
    .filter((m) => m.kind === 'moment')
    .sort((a, b) => a.timestamp_seconds - b.timestamp_seconds)

  async function handleEnhance() {
    setEnhancing(true)
    setEnhanceError(null)
    try {
      await flushPending()
      await requestEnhancedNotes(sessionId, tier)
      setView('enhanced') // the session listener delivers the stored result
    } catch (err) {
      setEnhanceError(err instanceof EnhanceNotesError ? err.message : "Recall couldn't enhance these notes. Please try again.")
    } finally {
      setEnhancing(false)
    }
  }

  // Make sure the latest edits are saved before the server reads the notes.
  async function flushPending() {
    if (!timer.current || !pending.current) return
    clearTimeout(timer.current)
    timer.current = null
    await persist(pending.current.doc, pending.current.plainText)
  }

  const showEnhanced = view === 'enhanced' && enhanced

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Notes view" className="flex items-center gap-1 rounded-lg border border-border-subtle p-0.5">
          {(['mine', 'enhanced'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              disabled={v === 'enhanced' && !enhanced}
              onClick={() => setView(v)}
              className={cn(
                'focus-ring rounded-md px-3 py-1.5 text-small font-medium transition-fast disabled:opacity-40',
                view === v ? 'bg-surface-active text-foreground' : 'text-subtle-foreground hover:text-foreground',
              )}
            >
              {v === 'mine' ? 'My notes' : 'Enhanced'}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-caption text-subtle-foreground transition-fast" aria-live="polite">
            {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : ''}
          </span>
          <ModelTierPicker variant="compact" value={tier} onChange={setTier} />
          <Button size="sm" leftIcon={<Sparkles />} loading={enhancing} disabled={enhancing} onClick={handleEnhance}>
            {enhanced ? 'Enhance again' : 'Enhance notes'}
          </Button>
        </div>
      </div>

      {enhanceError && <Alert variant="danger" title={enhanceError} />}

      {showEnhanced ? (
        <div className="flex flex-col gap-4 rounded-lg border border-border-subtle bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-subtle-foreground">
            <span>
              <span className="text-foreground">Your notes</span> · <span>added by Recall from the transcript</span>
            </span>
            <span className="flex items-center gap-2">
              {enhanced.tier_label}
              <button
                type="button"
                className="focus-ring inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-surface-hover hover:text-foreground"
                onClick={() => {
                  void navigator.clipboard?.writeText(enhancedNotesToText(enhanced)).then(() => {
                    setCopied(true)
                    setTimeout(() => setCopied(false), 1400)
                  })
                }}
              >
                <Copy className="size-3.5" aria-hidden />
                {copied ? 'Copied' : 'Copy'}
              </button>
            </span>
          </div>
          <EnhancedNotesView doc={enhanced} />
        </div>
      ) : (
        <>
          {/* The user's own notebook — editable after the meeting. */}
          <div className="min-h-[280px] rounded-lg border border-border-subtle bg-surface p-4">
            <RichNotesEditor
              key={sessionId}
              initialDoc={initialDoc}
              onChange={handleChange}
              options={editorOptions}
              showStamps={preferences.notes.showMeetingTimestamps}
              uploadTarget={{ workspaceId, authorId, noteId: sessionId }}
              placeholder="You didn't capture notes during this session. Add some, or let Recall write them from the transcript with Enhance notes.  /  for blocks"
              className="min-h-[240px]"
            />
          </div>
          <Small className="text-subtle-foreground">
            Enhance notes keeps everything you wrote and fills in the rest from the transcript — decisions, owners, numbers and answers.
          </Small>
        </>
      )}

      {preferences.notes.showMarkedMoments && moments.length > 0 && (
        <div className="flex flex-col gap-2">
          <Small className="font-medium text-subtle-foreground">Marked moments</Small>
          <ul className="flex flex-col gap-1.5">
            {moments.map((m, i) => (
              <li key={i} className="flex items-center gap-2 text-small text-muted-foreground">
                <Flag className="size-3.5 shrink-0 text-subtle-foreground" aria-hidden />
                {preferences.notes.showMeetingTimestamps && <span className="tabular-nums text-subtle-foreground">{fmt(m.timestamp_seconds)}</span>}
                {preferences.notes.showMeetingTimestamps && <span aria-hidden className="text-subtle-foreground">·</span>}
                <span>Marked moment</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
