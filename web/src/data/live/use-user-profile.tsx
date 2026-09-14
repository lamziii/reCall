import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { getDb } from '@/lib/firebase/firestore'
import { useAuth } from '@/lib/auth/auth-context'
import { isDemoMode } from './data-mode'
import type { UserProfile } from './onboarding'

export interface UserProfileState {
  profile: UserProfile | null
  loading: boolean
  onboardingCompleted: boolean
  error: string | null
  retry: () => void
}

const UserProfileContext = createContext<UserProfileState | null>(null)

/** One identity-scoped subscription for guards, settings and the product tour. */
export function UserProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const uid = user?.id ?? null
  const [attempt, setAttempt] = useState(0)
  const [snapshot, setSnapshot] = useState<{
    uid: string | null; profile: UserProfile | null; loading: boolean; error: string | null
  }>({ uid: null, profile: null, loading: false, error: null })
  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(() => {
    if (isDemoMode || !uid) {
      setSnapshot({ uid: null, profile: null, loading: false, error: null })
      return
    }
    let active = true
    setSnapshot({ uid, profile: null, loading: true, error: null })
    const fail = () => {
      if (active) setSnapshot({ uid, profile: null, loading: false, error: "We couldn't load your account. Check your connection and try again." })
    }
    const timeout = setTimeout(fail, 15_000)
    const unsubscribe = onSnapshot(doc(getDb(), 'users', uid), { includeMetadataChanges: true }, (snap) => {
      if (!active) return
      // An offline cache miss is not evidence that an account needs onboarding.
      if (!snap.exists() && snap.metadata.fromCache) return
      clearTimeout(timeout)
      setSnapshot({ uid, profile: snap.exists() ? { ...snap.data(), uid: snap.id } as UserProfile : null, loading: false, error: null })
    }, () => { clearTimeout(timeout); fail() })
    return () => { active = false; clearTimeout(timeout); unsubscribe() }
  }, [uid, attempt])

  // Mask the previous identity during render, before effects can subscribe to the new account.
  const current = !isDemoMode && uid && snapshot.uid === uid ? snapshot : null
  const value: UserProfileState = {
    profile: current?.profile ?? null,
    loading: !isDemoMode && !!uid && (!current || current.loading),
    onboardingCompleted: isDemoMode || current?.profile?.onboarding_completed === true,
    error: current?.error ?? null,
    retry,
  }
  return <UserProfileContext.Provider value={value}>{children}</UserProfileContext.Provider>
}

export function useUserProfile(): UserProfileState {
  const state = useContext(UserProfileContext)
  if (!state) throw new Error('useUserProfile must be used within UserProfileProvider.')
  return state
}
