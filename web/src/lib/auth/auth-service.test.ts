import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from 'firebase/auth'
const mocks = vi.hoisted(() => ({
  auth: { currentUser: null as User | null },
  listener: null as ((user: User | null) => Promise<void>) | null,
  unsubscribe: vi.fn(),
  popup: vi.fn(),
  signOut: vi.fn(),
}))
vi.mock('@/lib/firebase/auth', () => ({ getFirebaseAuth: () => mocks.auth }))
vi.mock('@/lib/firebase/config', () => ({ forceDemoMode: false }))
vi.mock('firebase/auth', async (original) => ({
  ...await original<typeof import('firebase/auth')>(),
  onAuthStateChanged: (_auth: unknown, callback: (user: User | null) => Promise<void>) => { mocks.listener = callback; return mocks.unsubscribe },
  signOut: mocks.signOut,
  signInWithPopup: mocks.popup,
}))
import { signInWithGoogle, subscribeToAuth } from './auth-service'
function pendingUser() {
  let resolve!: (token: string) => void
  let reject!: (error: unknown) => void
  const token = new Promise<string>((yes, no) => { resolve = yes; reject = no })
  const user = { uid: 'alice', displayName: 'Alice', email: 'alice@example.test', photoURL: null, getIdToken: vi.fn(() => token) } as unknown as User
  mocks.auth.currentUser = user
  return { user, resolve, reject }
}
beforeEach(() => { vi.clearAllMocks(); mocks.auth.currentUser = null })
describe('auth observer ordering', () => {
  it('never restores a user whose token refresh finishes after logout', async () => {
    const pending = pendingUser()
    const report = vi.fn()
    subscribeToAuth(report)
    const refresh = mocks.listener!(pending.user)
    mocks.auth.currentUser = null
    await mocks.listener!(null)
    pending.resolve('test-token')
    await refresh
    expect(report.mock.calls).toEqual([[null]])
  })
  it('ignores refreshes after unsubscribe', async () => {
    const pending = pendingUser()
    const report = vi.fn()
    const unsubscribe = subscribeToAuth(report)
    const refresh = mocks.listener!(pending.user)
    unsubscribe()
    pending.resolve('test-token')
    await refresh
    expect(report).not.toHaveBeenCalled()
    expect(mocks.unsubscribe).toHaveBeenCalledOnce()
  })
  it('does not sign a new account out when the previous refresh rejects', async () => {
    const pending = pendingUser()
    subscribeToAuth(vi.fn())
    const refresh = mocks.listener!(pending.user)
    mocks.auth.currentUser = null
    await mocks.listener!(null)
    pending.reject({ code: 'auth/user-disabled' })
    await refresh
    expect(mocks.signOut).not.toHaveBeenCalled()
  })
  it('requests Google account selection', async () => {
    const pending = pendingUser()
    mocks.popup.mockResolvedValue({ user: pending.user })
    expect((await signInWithGoogle()).user.id).toBe('alice')
    expect(mocks.popup.mock.calls[0][1].customParameters).toEqual({ prompt: 'select_account' })
  })
})
