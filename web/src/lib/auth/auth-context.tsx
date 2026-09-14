import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  refreshAuthUser,
  signInWithGoogle as svcSignInWithGoogle,
  signOutUser,
  subscribeToAuth,
  finishRedirectSignIn,
  authErrorMessage,
  type AuthUser,
} from './auth-service'

export interface AuthState {
  user: AuthUser | null
  loading: boolean
  error: string | null
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  /** Re-reads the current user after an in-app profile edit (e.g. Settings → personal info) so
   *  `user` reflects it immediately. `demoPatch` is only applied in demo mode (no persisted identity). */
  refreshUser: (demoPatch?: Partial<AuthUser>) => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeToAuth((next) => {
      setUser(next)
      setLoading(false)
    })
    let active = true
    void finishRedirectSignIn().catch((err: unknown) => {
      if (active) setError(authErrorMessage(err, "Sign-in couldn't finish. Please try again."))
    })
    return () => { active = false; unsubscribe() }
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      error,
      signInWithGoogle: async () => {
        await svcSignInWithGoogle()
      },
      signOut: signOutUser,
      refreshUser: async (demoPatch) => {
        const next = await refreshAuthUser(demoPatch)
        if (next) setUser(next)
      },
    }),
    [user, loading, error],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an <AuthProvider>.')
  return ctx
}
