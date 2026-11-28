import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { getDb } from '@/lib/firebase/firestore'
import { useAuth } from '@/lib/auth/auth-context'
import { isDemoMode } from './data-mode'
import type { UserProfile } from './onboarding'

export interface UserProfileState {
  profile: UserProfile | null
  loading: boolean
  /** True once we know the user has finished onboarding (or demo mode, which bypasses it). */
  onboardingCompleted: boolean
}

/**
 * Live subscription to the signed-in user's `users/{uid}` profile — the gate for onboarding
 * routing. In demo mode there is no Firebase, so onboarding is treated as complete.
 *
 * A DENIED/missing read resolves as `profile: null` (not an error): a brand-new user has no profile
 * yet, which reads as "not onboarded". We never block on it.
 *
 * The loaded profile is tagged with the uid it belongs to, so `loading` stays true from the moment a
 * user signs in until THEIR profile has been read. Otherwise the first render after sign-in would
 * report "loaded, not onboarded" and a gate could route a finished user to /onboarding.
 */
export function useUserProfile(): UserProfileState {
  const { user } = useAuth()
  const [loaded, setLoaded] = useState<{ uid: string; profile: UserProfile | null } | null>(null)

  useEffect(() => {
    if (isDemoMode || !user) return
    const uid = user.id
    const unsub = onSnapshot(
      doc(getDb(), 'users', uid),
      (snap) => setLoaded({ uid, profile: snap.exists() ? ({ uid: snap.id, ...snap.data() } as UserProfile) : null }),
      () => setLoaded({ uid, profile: null }),
    )
    return unsub
  }, [user])

  const current = !isDemoMode && user && loaded?.uid === user.id ? loaded : null
  const loading = !isDemoMode && !!user && !current
  const profile = current?.profile ?? null
  const onboardingCompleted = isDemoMode ? true : profile?.onboarding_completed === true
  return { profile, loading, onboardingCompleted }
}
