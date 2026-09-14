'use client'

/**
 * People persistence — the live-mode `people` collection (workspace-scoped directory of registered
 * or external contacts). Mirrors projects-store.ts's shape. There is no demo/localStorage backend
 * here: People only exists live (see data/people/live-people-map.ts for the view-model mapping that
 * lets the existing demo-built UI render it unchanged).
 */
import { collection, deleteDoc, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { getDb } from '@/lib/firebase/firestore'
import { normalizeEmail } from '@/views/onboarding/validation'
import type { LivePersonDoc } from './types'

export interface CreatePersonInput {
  workspaceId: string
  displayName: string
  email?: string | null
  title?: string | null
  organization?: string | null
  createdBy: string
}

export interface PersonPatch {
  displayName?: string
  email?: string | null
  title?: string | null
  organization?: string | null
}

export async function createPerson(input: CreatePersonInput): Promise<string> {
  const ref = doc(collection(getDb(), 'people'))
  const email = input.email?.trim() || null
  const payload: Omit<LivePersonDoc, 'id'> = {
    workspace_id: input.workspaceId,
    display_name: input.displayName.trim(),
    email,
    normalized_email: email ? normalizeEmail(email) : null,
    title: input.title?.trim() || null,
    organization: input.organization?.trim() || null,
    avatar_url: null,
    user_id: null,
    status: 'external',
    created_by: input.createdBy,
    created_at: serverTimestamp() as unknown as null,
    updated_at: serverTimestamp() as unknown as null,
  }
  await setDoc(ref, payload)
  return ref.id
}

export async function updatePerson(id: string, patch: PersonPatch): Promise<void> {
  const fields: Record<string, unknown> = { updated_at: serverTimestamp() }
  if (patch.displayName !== undefined) fields.display_name = patch.displayName.trim()
  if (patch.email !== undefined) {
    const email = patch.email?.trim() || null
    fields.email = email
    fields.normalized_email = email ? normalizeEmail(email) : null
  }
  if (patch.title !== undefined) fields.title = patch.title?.trim() || null
  if (patch.organization !== undefined) fields.organization = patch.organization?.trim() || null
  await updateDoc(doc(getDb(), 'people', id), fields)
}

export async function deletePerson(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), 'people', id))
}

export async function getPerson(id: string): Promise<LivePersonDoc | null> {
  const snap = await getDoc(doc(getDb(), 'people', id))
  return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<LivePersonDoc, 'id'>) }) : null
}

export function subscribePeople(
  workspaceId: string,
  onData: (people: LivePersonDoc[]) => void,
  onError: (err: unknown) => void = () => {},
): () => void {
  const q = query(collection(getDb(), 'people'), where('workspace_id', '==', workspaceId))
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LivePersonDoc, 'id'>) }))),
    onError,
  )
}
