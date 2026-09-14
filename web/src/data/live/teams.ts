'use client'

/**
 * Teams persistence — the live-mode `teams` collection plus its `members` subcollection
 * (teams/{teamId}/members/{personId}, doc id = person id so adding twice is a no-op). Mirrors
 * projects-store.ts's shape. Live-only, same reasoning as data/live/people.ts.
 */
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { getDb } from '@/lib/firebase/firestore'
import type { LiveTeamDoc, LiveTeamMemberDoc } from './types'

export interface CreateTeamInput {
  workspaceId: string
  name: string
  description?: string | null
  createdBy: string
}

export interface TeamPatch {
  name?: string
  description?: string | null
}

export async function createTeam(input: CreateTeamInput): Promise<string> {
  const ref = doc(collection(getDb(), 'teams'))
  const payload: Omit<LiveTeamDoc, 'id'> = {
    workspace_id: input.workspaceId,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    created_by: input.createdBy,
    created_at: serverTimestamp() as unknown as null,
    updated_at: serverTimestamp() as unknown as null,
  }
  await setDoc(ref, payload)
  return ref.id
}

export async function updateTeam(id: string, patch: TeamPatch): Promise<void> {
  const fields: Record<string, unknown> = { updated_at: serverTimestamp() }
  if (patch.name !== undefined) fields.name = patch.name.trim()
  if (patch.description !== undefined) fields.description = patch.description?.trim() || null
  await updateDoc(doc(getDb(), 'teams', id), fields)
}

export async function deleteTeam(id: string): Promise<void> {
  await deleteDoc(doc(getDb(), 'teams', id))
}

export function subscribeTeams(
  workspaceId: string,
  onData: (teams: LiveTeamDoc[]) => void,
  onError: (err: unknown) => void = () => {},
): () => void {
  const q = query(collection(getDb(), 'teams'), where('workspace_id', '==', workspaceId))
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LiveTeamDoc, 'id'>) }))),
    onError,
  )
}

export function subscribeTeam(
  teamId: string,
  onData: (team: LiveTeamDoc | null) => void,
  onError: (err: unknown) => void = () => {},
): () => void {
  return onSnapshot(
    doc(getDb(), 'teams', teamId),
    (snap) => onData(snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<LiveTeamDoc, 'id'>) }) : null),
    onError,
  )
}

export function subscribeTeamMembers(
  teamId: string,
  onData: (members: LiveTeamMemberDoc[]) => void,
  onError: (err: unknown) => void = () => {},
): () => void {
  return onSnapshot(
    collection(getDb(), 'teams', teamId, 'members'),
    (snap) => onData(snap.docs.map((d) => d.data() as LiveTeamMemberDoc)),
    onError,
  )
}

export async function addTeamMember(teamId: string, personId: string, addedBy: string): Promise<void> {
  await setDoc(doc(getDb(), 'teams', teamId, 'members', personId), {
    person_id: personId,
    added_by: addedBy,
    added_at: serverTimestamp(),
  })
}

export async function removeTeamMember(teamId: string, personId: string): Promise<void> {
  await deleteDoc(doc(getDb(), 'teams', teamId, 'members', personId))
}

/** One-shot lookup of which teams a Person belongs to (workspace's team count is small, so a
 *  per-team membership check is cheap — avoids a collectionGroup index just for a detail page). */
export async function getPersonTeams(workspaceId: string, personId: string): Promise<LiveTeamDoc[]> {
  const teamsSnap = await getDocs(query(collection(getDb(), 'teams'), where('workspace_id', '==', workspaceId)))
  const teams = teamsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LiveTeamDoc, 'id'>) }))
  const memberSnaps = await Promise.all(teams.map((t) => getDoc(doc(getDb(), 'teams', t.id, 'members', personId))))
  return teams.filter((_, i) => memberSnaps[i].exists())
}
