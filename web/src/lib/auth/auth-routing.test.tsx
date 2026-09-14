// @vitest-environment jsdom
import { StrictMode } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from './auth-service'

const mocks = vi.hoisted(() => ({
  user: null as AuthUser | null,
  loading: false,
  navigate: vi.fn(),
  pathname: '/login',
  search: '?next=%2Fapp%2Fsessions%2F123',
  subscriptions: [] as { next: (snap: unknown) => void; error: () => void; unsubscribe: ReturnType<typeof vi.fn> }[],
}))
vi.mock('./auth-context', () => ({ useAuth: () => ({ user: mocks.user, loading: mocks.loading, signOut: vi.fn() }) }))
vi.mock('@/lib/firebase/firestore', () => ({ getDb: () => ({}) }))
vi.mock('@/data/live/data-mode', () => ({ isDemoMode: false }))
vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, _collection: string, uid: string) => uid,
  onSnapshot: (_ref: string, options: { includeMetadataChanges: boolean }, next: (snap: unknown) => void, error: () => void) => {
    expect(options.includeMetadataChanges).toBe(true)
    const subscription = { next, error, unsubscribe: vi.fn() }
    mocks.subscriptions.push(subscription)
    return subscription.unsubscribe
  },
}))
vi.mock('@/lib/router-compat', () => ({
  useLocation: () => ({ pathname: mocks.pathname, search: mocks.search }),
  Navigate: ({ to }: { to: string }) => { mocks.navigate(to); return null },
}))
import { UserProfileProvider, useUserProfile } from '@/data/live/use-user-profile'
import { RedirectIfAuthed, RequireAuth, RequireOnboarded } from './require-auth'

const user = { id: 'alice', email: 'alice@example.test', name: 'Alice' }
const snapshot = (completed: boolean, exists = true, fromCache = false) => ({
  exists: () => exists, id: 'alice', data: () => ({ onboarding_completed: completed }), metadata: { fromCache },
})
function Login() { return <UserProfileProvider><RedirectIfAuthed><p>Sign in</p></RedirectIfAuthed></UserProfileProvider> }
afterEach(() => { cleanup(); vi.useRealTimers() })
beforeEach(() => { mocks.user = null; mocks.loading = false; mocks.navigate.mockClear(); mocks.subscriptions = []; mocks.pathname = '/login'; mocks.search = '?next=%2Fapp%2Fsessions%2F123' })

describe('authentication and profile routing', () => {
  it('waits through hydration and delayed Google profile before one destination decision', () => {
    mocks.loading = true
    const view = render(<Login />)
    expect(screen.queryByText('Sign in')).toBeNull()
    expect(mocks.navigate).not.toHaveBeenCalled()
    mocks.loading = false
    view.rerender(<Login />)
    expect(screen.getByText('Sign in')).toBeTruthy()
    mocks.user = user
    view.rerender(<Login />)
    expect(mocks.navigate).not.toHaveBeenCalled()
    act(() => mocks.subscriptions.at(-1)!.next(snapshot(true)))
    expect(mocks.navigate).toHaveBeenLastCalledWith('/app/sessions/123')
    expect(mocks.navigate.mock.calls.flat().some((path) => path.startsWith('/onboarding'))).toBe(false)
  })
  it('routes an authenticated login visit only after the profile resolves', () => {
    mocks.user = user
    render(<StrictMode><Login /></StrictMode>)
    expect(mocks.subscriptions[0].unsubscribe).toHaveBeenCalledOnce()
    expect(mocks.navigate).not.toHaveBeenCalled()
    act(() => mocks.subscriptions.at(-1)!.next(snapshot(false, false)))
    expect(mocks.navigate).toHaveBeenLastCalledWith('/onboarding?next=%2Fapp%2Fsessions%2F123')
  })
  it('never uses the previous account profile during an account switch', () => {
    mocks.user = user
    const view = render(<Login />)
    act(() => mocks.subscriptions.at(-1)!.next(snapshot(true)))
    mocks.navigate.mockClear()
    mocks.user = { ...user, id: 'bob' }
    view.rerender(<Login />)
    act(() => mocks.subscriptions[0].next(snapshot(true)))
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
  it('shows retry instead of onboarding on a failed profile read', () => {
    mocks.user = user
    render(<Login />)
    act(() => mocks.subscriptions.at(-1)!.error())
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
    expect(mocks.navigate).not.toHaveBeenCalled()
    act(() => screen.getByRole('button', { name: 'Try again' }).click())
    act(() => mocks.subscriptions.at(-1)!.next(snapshot(true)))
    expect(mocks.navigate).toHaveBeenLastCalledWith('/app/sessions/123')
  })
  it('does not misclassify an offline cache miss and bounds the loading state', () => {
    vi.useFakeTimers()
    mocks.user = user
    render(<Login />)
    act(() => mocks.subscriptions.at(-1)!.next(snapshot(false, false, true)))
    expect(mocks.navigate).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(15_000))
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(mocks.navigate).not.toHaveBeenCalled()
  })
  it('preserves a protected URL when logged out', () => {
    mocks.pathname = '/app/notes/123'
    mocks.search = '?folder=work'
    render(<RequireAuth><p>Private</p></RequireAuth>)
    expect(screen.queryByText('Private')).toBeNull()
    expect(mocks.navigate).toHaveBeenLastCalledWith('/login?next=%2Fapp%2Fnotes%2F123%3Ffolder%3Dwork')
  })
  it('shares one profile subscription across guards and other consumers', () => {
    mocks.user = user
    function Consumer() { useUserProfile(); return null }
    render(<UserProfileProvider><RequireOnboarded><Consumer /><Consumer /></RequireOnboarded></UserProfileProvider>)
    act(() => mocks.subscriptions.at(-1)!.next(snapshot(true)))
    expect(mocks.subscriptions).toHaveLength(1)
  })
})
