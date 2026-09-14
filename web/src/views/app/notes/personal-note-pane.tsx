'use client'

/**
 * PersonalNotePane (/app/notes/[id]) — the editor for a standalone personal note. Reuses the SAME
 * Tiptap editor as meeting notes via NoteEditorFrame. `/app/notes/new` creates a fresh note and
 * redirects to its real id. Title + content autosave (debounced); icon/favorite/folder/trash save
 * immediately. Delete moves the note to Trash (recoverable) — it is never hard-deleted here.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from '@/lib/router-compat'
import { Check, Copy, MoreHorizontal, Star, Trash2 } from '@/components/icons'
import { EmptyState } from '@/components/feedback/empty-state'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/auth/auth-context'
import { useWorkspace } from '@/data/live/workspace-context'
import { createNote, getNote, subscribeFolders, updateNote } from '@/data/notes/notes-store'
import { asPaperStyle, displayTitle, type NoteFolderDoc, type PersonalNoteDoc } from '@/data/notes/note-model'
import { useNoteAutosave, type NoteDraft } from '@/data/notes/use-note-autosave'
import { Alert, useToast } from '@/components/feedback'
import { useRecallPreferences } from '@/settings/settings-context'
import { PageStyleItems } from '@/components/notes/page-style-menu'
import { NOTES_ALL, notePath } from './routes'
import { NoteEditorFrame, type Crumb } from './note-editor-frame'


/** Walks folder → parent chain into ordered breadcrumb labels (root first). */
function folderCrumbs(folders: NoteFolderDoc[], folderId: string | null): string[] {
  const byId = new Map(folders.map((f) => [f.id, f]))
  const out: string[] = []
  const seen = new Set<string>()
  let cur = folderId
  while (cur && !seen.has(cur)) {
    seen.add(cur)
    const f = byId.get(cur)
    if (!f) break
    out.unshift(f.name)
    cur = f.parent_id ?? null
  }
  return out
}

export function PersonalNotePane() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  return <PersonalNoteEditor key={`${user?.id}:${id}`} id={id} />
}

function PersonalNoteEditor({ id }: { id?: string }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { workspaceId } = useWorkspace()
  const { preferences } = useRecallPreferences()
  const authorId = user?.id ?? 'unknown'

  const [note, setNote] = useState<PersonalNoteDoc | null>(null)
  const [status, setStatus] = useState<'loading' | 'saved' | 'notfound' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const { toast } = useToast()
  const [folders, setFolders] = useState<NoteFolderDoc[]>([])

  const creating = useRef<Promise<string> | null>(null)
  const save = useCallback(async (draft: NoteDraft) => { if (id && id !== 'new') await updateNote(id, draft) }, [id])
  const autosave = useNoteAutosave(`recall:note-draft:${authorId}:${id}`, save)

  useEffect(() => subscribeFolders(workspaceId, authorId, setFolders), [workspaceId, authorId])

  useEffect(() => {
    let cancelled = false
    async function run() {
      if (!id) return
      if (id === 'new') {
        creating.current ??= createNote({ workspaceId, authorId, paperStyle: preferences.notes.defaultPaperStyle }).catch((error: unknown) => { creating.current = null; throw error })
        const newId = await creating.current
        if (!cancelled) navigate(notePath(newId), { replace: true })
        return
      }
      setStatus('loading')
      const loaded = await getNote(id)
      if (cancelled) return
      if (!loaded) {
        setStatus('notfound')
        return
      }
      setNote({ ...loaded, ...autosave.initialDraft })
      setStatus('saved')
    }
    void run().catch(() => { if (!cancelled) setStatus('error') })
    return () => {
      cancelled = true
    }
  }, [id, workspaceId, authorId, preferences.notes.defaultPaperStyle, navigate, autosave.initialDraft, attempt])

  const initialDoc = useMemo(() => note?.doc ?? null, [note?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (status === 'error') return <EmptyState title="Couldn't load this note" description="Check your connection and try again." action={<Button onClick={() => setAttempt((value) => value + 1)}>Try again</Button>} />

  if (status === 'loading' || id === 'new') {
    return <div className="flex flex-1 items-center justify-center text-small text-subtle-foreground">Loading…</div>
  }
  if (status === 'notfound' || !note || !initialDoc) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          title="Note not found"
          description="This note may have been deleted."
          action={<Button variant="secondary" onClick={() => navigate(NOTES_ALL)}>Back to Notes</Button>}
        />
      </div>
    )
  }

  const crumbs: Crumb[] = [{ label: 'Notes', to: NOTES_ALL }, ...folderCrumbs(folders, note.folder_id ?? null).map((label) => ({ label }))]

  async function duplicate() {
    if (!await autosave.flush()) return
    const latest = id ? await getNote(id) : null
    if (!latest) return
    const copyId = await createNote({ workspaceId, authorId, title: `${displayTitle(latest.title)} (copy)`, folderId: note!.folder_id ?? null, doc: latest.doc, paperStyle: asPaperStyle(note!.paper_style) })
    navigate(notePath(copyId))
  }

  async function moveToTrash() {
    if (!await autosave.flush()) return
    await updateNote(note!.id, { trashed: true })
    navigate(NOTES_ALL)
  }

  function reportFailure() { toast({ title: "Couldn't save your change", description: 'Check your connection and try again.', variant: 'danger' }) }
  const actions = (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <button type="button" aria-label="Note actions" className="focus-ring flex size-8 items-center justify-center rounded-md text-subtle-foreground transition-fast hover:bg-surface-hover hover:text-foreground [&>svg]:size-4">
          <MoreHorizontal />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent width={200} placement="bottom-end">
        <DropdownMenuItem
          icon={<Star />}
          onSelect={() => {
            const favorite = !note.favorite
            setNote((n) => (n ? { ...n, favorite } : n))
            void updateNote(note.id, { favorite }).catch(reportFailure)
          }}
        >
          {note.favorite ? 'Remove favorite' : 'Add to favorites'}
        </DropdownMenuItem>
        <DropdownMenuItem icon={<Copy />} onSelect={() => { void duplicate().catch(reportFailure) }}>Duplicate</DropdownMenuItem>
        <DropdownMenuSeparator />
        <PageStyleItems
          value={asPaperStyle(note.paper_style)}
          onChange={(paper) => { setNote((n) => (n ? { ...n, paper_style: paper } : n)); void updateNote(note.id, { paperStyle: paper }).catch(reportFailure) }}
        />
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Move to folder</DropdownMenuLabel>
        <DropdownMenuItem
          icon={note.folder_id === null ? <Check /> : undefined}
          onSelect={() => { setNote((n) => (n ? { ...n, folder_id: null } : n)); void updateNote(note.id, { folderId: null }).catch(reportFailure) }}
        >
          Uncategorized
        </DropdownMenuItem>
        {folders.map((f) => (
          <DropdownMenuItem
            key={f.id}
            icon={note.folder_id === f.id ? <Check /> : undefined}
            onSelect={() => { setNote((n) => (n ? { ...n, folder_id: f.id } : n)); void updateNote(note.id, { folderId: f.id }).catch(reportFailure) }}
          >
            {f.name}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem icon={<Trash2 />} danger onSelect={() => { void moveToTrash().catch(reportFailure) }}>Move to Trash</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  return (
    <NoteEditorFrame
      titleKey={note.id}
      crumbs={crumbs}
      icon={note.icon ?? null}
      onIconChange={(icon) => { setNote((n) => (n ? { ...n, icon } : n)); void updateNote(note.id, { icon }).catch(reportFailure) }}
      title={note.title}
      onTitleChange={(title) => autosave.stage({ title })}
      actions={actions}
      saveLabel={autosave.status === 'saving' ? 'Saving…' : autosave.status === 'error' ? 'Not saved' : 'Saved'}
      banner={(autosave.status === 'error' || autosave.localError) && <div className="mb-4"><Alert variant="danger" title={autosave.localError ? 'Changes are not backed up on this device. Keep this page open until saved.' : 'Unsaved changes recovered. Retry saving when connected.'} /><Button variant="secondary" onClick={() => { void autosave.flush() }}>Retry save</Button></div>}
      initialDoc={initialDoc}
      onDocChange={(doc) => autosave.stage({ doc })}
      paperStyle={asPaperStyle(note.paper_style)}
    />
  )
}
