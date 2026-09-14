import { doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { getDb } from '@/lib/firebase/firestore'
import type { AuthUser } from '@/lib/auth/auth-service'
import { DEFAULT_PLAN } from '@/data/plans'

export function workspaceIdForUser(uid: string): string { return `ws-${uid}` }
const PENDING_WORKSPACE_KEY = 'recall:pending-workspace-name'

/** Atomic, create-only bootstrap. Failed reads abort; concurrent tabs retry without resetting data.
 * Requires the owner bootstrap get/getAfter rules in firebase/firestore.rules. */
export async function ensureWorkspace(user: AuthUser): Promise<string> {
  const db = getDb()
  const workspaceId = workspaceIdForUser(user.id)
  let pendingName: string | undefined
  try { pendingName = window.localStorage.getItem(PENDING_WORKSPACE_KEY)?.trim() } catch { /* storage is optional */ }
  const wsRef = doc(db, 'workspaces', workspaceId)
  const memberRef = doc(db, 'workspaces', workspaceId, 'members', user.id)
  const userRef = doc(db, 'users', user.id)
  let timeout: ReturnType<typeof setTimeout> | undefined
  try { await Promise.race([runTransaction(db, async (transaction) => {
    const [workspace, member, profile] = await Promise.all([
      transaction.get(wsRef), transaction.get(memberRef), transaction.get(userRef),
    ])
    if (workspace.exists() && workspace.data().owner_id !== user.id) throw new Error('Workspace ownership could not be verified.')
    if (!workspace.exists()) transaction.set(wsRef, {
      name: pendingName || `${user.name}'s Workspace`, owner_id: user.id, plan: DEFAULT_PLAN,
      onboarding_completed: false, created_at: serverTimestamp(), updated_at: serverTimestamp(),
    })
    if (!member.exists()) transaction.set(memberRef, { role: 'owner', created_at: serverTimestamp() })
    if (!profile.exists()) {
      const [firstName, ...rest] = user.name.trim().split(/\s+/)
      transaction.set(userRef, {
        uid: user.id, display_name: user.name || null, first_name: firstName || null,
        last_name: rest.join(' ') || null, email: user.email || null, photo_url: user.photoURL ?? null,
        workspace_id: workspaceId, role: 'owner', onboarding_status: 'not_started', onboarding_step: 0,
        onboarding_completed: false, tutorial_completed: false, two_factor_status: null, use_cases: [],
        created_at: serverTimestamp(), updated_at: serverTimestamp(),
      })
    }
  }), new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error('Workspace setup timed out. Please retry.')), 15000) })]) }
  finally { clearTimeout(timeout) }
  try { window.localStorage.removeItem(PENDING_WORKSPACE_KEY) } catch { /* storage is optional */ }
  return workspaceId
}

export const bootstrapWorkspace = ensureWorkspace
