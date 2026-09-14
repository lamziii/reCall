import type { ReactNode } from 'react'
import { Navigate, useLocation } from '@/lib/router-compat'
import { useAuth } from './auth-context'
import { useUserProfile } from '@/data/live/use-user-profile'
import { authReturnTo, authRoute } from './return-to'
import { Button } from '@/components/ui/button'

/** Full-screen loading while auth state resolves. Dark to match the pre-auth surfaces. */
function AuthLoading() {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-bg" data-theme="dark">
      <div role="status"><span className="sr-only">Loading your account…</span><div className="size-6 animate-spin rounded-full border-2 border-border-subtle border-t-foreground" aria-hidden /></div>
    </div>
  )
}

function ProfileError({ message, retry }: { message: string; retry: () => void }) {
  const { signOut } = useAuth()
  return <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
    <p role="alert">{message}</p>
    <Button onClick={retry}>Try again</Button>
    <Button variant="text" onClick={() => { void signOut().catch(retry) }}>Sign out</Button>
  </div>
}

/** Gate for the authenticated /app tree — redirects to /login when signed out. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoading />
  if (!user) return <Navigate to={authRoute('/login', location.pathname + location.search)} replace />
  return <>{children}</>
}

/**
 * Gate for the /app tree: the user must be signed in AND have finished onboarding. An authenticated
 * user who hasn't completed onboarding is sent to /onboarding to resume. In demo mode onboarding is
 * bypassed (useUserProfile reports completed).
 *
 * No redirect loop: /app → /onboarding only when incomplete; /onboarding → /app only when complete.
 */
export function RequireOnboarded({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const { loading: profileLoading, onboardingCompleted, error, retry } = useUserProfile()

  if (authLoading || (user && profileLoading)) return <AuthLoading />
  if (!user) return <Navigate to={authRoute('/login', location.pathname + location.search)} replace />
  if (error) return <ProfileError message={error} retry={retry} />
  if (!onboardingCompleted) return <Navigate to={authRoute('/onboarding', location.pathname + location.search)} replace />
  return <>{children}</>
}

/** Inverse gate for /login — sends signed-in users onward (to /onboarding if unfinished, else /app). */
export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth()
  const { loading: profileLoading, onboardingCompleted, error, retry } = useUserProfile()
  const location = useLocation()
  const destination = authReturnTo(location.search)

  if (authLoading || (user && profileLoading)) return <AuthLoading />
  if (user && error) return <ProfileError message={error} retry={retry} />
  if (user) return <Navigate to={onboardingCompleted ? destination : authRoute('/onboarding', destination)} replace />
  return <>{children}</>
}
