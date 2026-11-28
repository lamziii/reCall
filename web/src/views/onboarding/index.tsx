import { useEffect, useState } from 'react'
import { useNavigate } from '@/lib/router-compat'
import { useAuth } from '@/lib/auth/auth-context'
import { currentAuthProvider } from '@/lib/auth/auth-service'
import { isDemoMode } from '@/data/live/data-mode'
import { beginOnboarding, loadUserProfile, loadWorkspaceFields, type AuthProvider, type OnboardingWorkspaceFields } from '@/data/live/onboarding'
import { PublicActionButton } from '@/views/public/ui'
import { AuthLoading, AuthShell, FormAlert } from '@/views/public/auth-shell'
import { CreateAccountScreen } from './create-account-screen'
import { WelcomeScreen } from './welcome-screen'

type Phase =
  | { kind: 'loading' }
  | { kind: 'account' }
  | { kind: 'welcome'; workspaceId: string; provider: AuthProvider; workspace: OnboardingWorkspaceFields | null }
  | { kind: 'error' }

/**
 * Sign-up in two screens:
 *   1. Create your account (Google, or email + password).
 *   2. Welcome — your name, and "Just me" or "With my team" (Recall Pro or Teams).
 * Then straight into the app. Which screen shows is driven by the auth state: signed out → 1; signed
 * in and not onboarded → 2 (also how an unfinished sign-up resumes); onboarded → /app. Everything the
 * old 8-step flow asked that Recall doesn't use was dropped; regional formats are detected silently,
 * and two-factor setup lives in Settings → Account.
 */
export function OnboardingPage() {
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' })
  const uid = user?.id ?? null

  // Demo mode has no onboarding — the app is entered directly.
  useEffect(() => {
    if (isDemoMode) navigate('/app', { replace: true })
  }, [navigate])

  useEffect(() => {
    if (isDemoMode || authLoading) return
    if (!user) {
      setPhase({ kind: 'account' })
      return
    }
    // A just-created account keeps screen 1 (with its busy button) on screen until screen 2 is ready.
    const signedIn = user
    let cancelled = false
    async function load() {
      const profile = await loadUserProfile(signedIn.id)
      if (cancelled) return
      if (profile?.onboarding_completed) {
        navigate('/app', { replace: true })
        return
      }
      const provider = profile?.auth_provider ?? currentAuthProvider() ?? 'password'
      const workspaceId = await beginOnboarding(signedIn, provider)
      const workspace = await loadWorkspaceFields(workspaceId)
      if (!cancelled) setPhase({ kind: 'welcome', workspaceId, provider, workspace })
    }
    load().catch(() => {
      if (!cancelled) setPhase({ kind: 'error' })
    })
    return () => {
      cancelled = true
    }
    // Keyed on the uid, not the user object: refreshing the same person's profile must not restart this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, authLoading, navigate])

  if (phase.kind === 'account') return <CreateAccountScreen />

  if (phase.kind === 'welcome' && user) {
    return <WelcomeScreen user={user} workspaceId={phase.workspaceId} provider={phase.provider} workspace={phase.workspace} />
  }

  if (phase.kind === 'error') {
    return (
      <AuthShell title="Something went wrong." subtitle="We couldn't load your setup">
        <FormAlert>Check your connection and try again.</FormAlert>
        <PublicActionButton size="lg" className="h-[46px] w-full text-[15px]" onClick={() => window.location.reload()}>
          Try again
        </PublicActionButton>
      </AuthShell>
    )
  }

  return <AuthLoading />
}
