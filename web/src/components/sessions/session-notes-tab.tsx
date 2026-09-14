'use client'

/**
 * Notes tab for the completed Session Review. Shows the user's OWN notebook captured during the live
 * meeting, now with the SAME rich block editor (RichNotesEditor), still editable afterward.
 *
 * ONE source of truth: reads/writes the exact `sessions/{id}.user_notes.{authorId}` field the Active
 * Session / dock / PiP wrote — via saveSessionNote. Legacy plain-text notes render correctly
 * (migration-on-read via toNotesDoc). Existing 'moment' marks are preserved on edit.
 */
import { useCallback, useMemo, useRef } from 'react'
import { Flag } from '@/components/icons'
import { Small } from '@/components/typography'
import { useAuth } from '@/lib/auth/auth-context'
import { RichNotesEditor } from '@/components/recording/rich-notes-editor'
import { saveSessionNote } from '@/data/active-session/notes-store'
import { toNotesDoc, structuredNotesToPlainText } from '@/data/active-session/notes-doc'
import { useNotesEditorOptions } from '@/data/notes/use-notes-editor-options'
import { useRecallPreferences } from '@/settings/settings-context'
import type { SessionUserNoteDoc } from '@/data/live/types'
import { useNoteAutosave, type NoteDraft } from '@/data/notes/use-note-autosave'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/feedback'


function fmt(total: number): string {
  const m = Math.floor(total / 60)
  const s = Math.floor(total % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function SessionNotesTab(props: { sessionId: string; workspaceId: string; userNotes: Record<string, SessionUserNoteDoc> | undefined }) {
  const { user } = useAuth()
  return <SessionNotesEditor key={`${user?.id}:${props.sessionId}`} {...props} />
}

function SessionNotesEditor({
  sessionId,
  workspaceId,
  userNotes,
}: {
  sessionId: string
  workspaceId: string
  userNotes: Record<string, SessionUserNoteDoc> | undefined
}) {
  const { user } = useAuth()
  const authorId = user?.id ?? 'unknown'
  const note = userNotes?.[authorId]
  const editorOptions = useNotesEditorOptions()
  const { preferences } = useRecallPreferences()

  const marksRef = useRef(note?.marks ?? [])
  const save = useCallback(async (draft: NoteDraft) => {
    if (!draft.doc) return
    await saveSessionNote(sessionId, { content: structuredNotesToPlainText(draft.doc), doc: draft.doc, marks: marksRef.current, authorId, workspaceId, updatedAtMs: Date.now() })
  }, [sessionId, authorId, workspaceId])
  const autosave = useNoteAutosave(`recall:meeting-note-draft:${authorId}:${sessionId}`, save)
  const initialDoc = useMemo(() => autosave.initialDraft?.doc ?? toNotesDoc(note), [sessionId, authorId, autosave.initialDraft]) // eslint-disable-line react-hooks/exhaustive-deps

  const moments = (marksRef.current ?? [])
    .filter((m) => m.kind === 'moment')
    .sort((a, b) => a.timestamp_seconds - b.timestamp_seconds)

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div className="flex items-baseline justify-between">
        <div>
          <h2 className="text-title font-semibold text-foreground">My Notes</h2>
          <Small className="text-subtle-foreground">Notes you captured during this session.</Small>
        </div>
        <span className="text-caption text-subtle-foreground transition-fast" aria-live="polite">
          {autosave.status === 'saving' ? 'Saving…' : autosave.status === 'error' ? 'Not saved' : 'Saved'}
        </span>
      </div>

      {(autosave.status === 'error' || autosave.localError) && <div><Alert variant="danger" title={autosave.localError ? 'Keep this page open until changes are saved.' : 'Unsaved changes recovered. Retry saving when connected.'} /><Button variant="secondary" onClick={() => { void autosave.flush() }}>Retry save</Button></div>}

      {/* The user's own notebook — quiet, distinct from AI review content. Editable after the meeting. */}
      <div className="min-h-[280px] rounded-lg border border-border-subtle bg-surface p-4">
        <RichNotesEditor
          key={sessionId}
          initialDoc={initialDoc}
          onChange={(doc) => autosave.stage({ doc })}
          options={editorOptions}
          uploadTarget={{ workspaceId, authorId, noteId: sessionId }}
          placeholder="You didn't capture notes during this session. You can add them here.  /  for blocks"
          className="min-h-[240px]"
        />
      </div>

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
