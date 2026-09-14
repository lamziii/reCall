import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from '@/lib/router-compat'
import { authReturnTo } from '@/lib/auth/return-to'
import { useAuth } from '@/lib/auth/auth-context'
import { useUserProfile } from '@/data/live/use-user-profile'
import { isDemoMode } from '@/data/live/data-mode'
import { beginOnboarding, completeOnboarding, loadWorkspaceFields } from '@/data/live/onboarding'
import { currentAuthProvider } from '@/lib/auth/auth-service'
import { Wordmark } from '@/components/branding'
import { Button } from '@/components/ui/button'
import { FormField, Input } from '@/components/forms'
import { Alert } from '@/components/feedback'
import { BetaNotice, GuestButton } from '@/components/beta/beta-notice'
import { CreateAccountStep } from './steps/create-account'
import { INITIAL_FORM } from './types'
import type { OnboardingForm } from './types'
import { OnboardingLayout } from './onboarding-layout'

export function OnboardingPage() {
  const navigate = useNavigate()
  const destination = authReturnTo(useLocation().search)
  const { user, loading, signOut } = useAuth()
  const { profile, onboardingCompleted, loading: profileLoading, error: profileError, retry } = useUserProfile()
  const [form, setForm] = useState<OnboardingForm>(INITIAL_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const update = useCallback((patch: Partial<OnboardingForm>) => setForm(f => ({ ...f, ...patch })), [])
  useEffect(() => {
    if (isDemoMode || (user && onboardingCompleted)) navigate(destination, { replace: true })
  }, [user, onboardingCompleted, navigate, destination])
  useEffect(() => {
    if (!user) return
    setForm(f => ({ ...f, fullName: f.fullName || user.name, workspaceName: f.workspaceName || 'My workspace', password: '', confirmPassword: '' }))
  }, [user])
  async function finish(event: React.FormEvent) {
    event.preventDefault()
    if (!user || saving) return
    if (!form.workspaceName.trim()) { setError('Give your workspace a name.'); return }
    setSaving(true)
    setError(null)
    try {
      const workspaceId = await beginOnboarding(user, currentAuthProvider() ?? 'password')
      // Existing setup can resume without overwriting its workspace name with a default.
      const existing = await loadWorkspaceFields(workspaceId)
      await completeOnboarding({ uid: user.id, workspaceId, finalStep: 2,
        profile: { display_name: form.fullName.trim() || user.name },
        workspace: { name: form.workspaceName === 'My workspace' && profile?.onboarding_step ? existing?.name || form.workspaceName : form.workspaceName.trim() },
      })
      // The profile subscription owns the redirect, avoiding a stale-profile bounce to setup.
      retry()
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(code === 'permission-denied'
        ? 'Your account is ready, but workspace setup is unavailable in this beta. Try again later, or explore as a guest below.'
        : 'Your account is safe. We could not finish your workspace setup. Check your connection and try again, or explore as a guest.')
    } finally { setSaving(false) }
  }
  return <OnboardingLayout>
    <a href="/" className="focus-ring absolute left-6 top-6 rounded text-small text-muted-foreground">← Back to site</a>
    <div className="mb-8 flex justify-center"><a href="/" aria-label="Recall home"><Wordmark size="lg" /></a></div>
    <div className="rounded-2xl border border-border bg-surface/60 p-7 sm:p-9 lg:grid lg:grid-cols-[1fr_1.1fr] lg:gap-x-14 lg:items-start">
      <div className="mb-6 lg:col-start-1"><h1 className="text-3xl font-semibold tracking-tight">{user ? 'Make room for your work.' : 'Your next idea starts here.'}</h1><p className="mt-3 text-small leading-relaxed text-muted-foreground">{user ? 'Name your workspace to get started.' : 'A place for your ideas and what comes next.'}</p></div>
      <div className="mb-6 lg:col-start-1"><BetaNotice /></div>
      <div className="lg:col-start-2 lg:row-start-1 lg:row-span-3">
      {loading || (user && profileLoading) ? <p role="status" className="py-8 text-center text-muted-foreground">Getting your account ready…</p> : user ? <form onSubmit={finish} className="flex flex-col gap-5">
        <p className="text-small text-muted-foreground">Signed in as <span className="text-foreground">{user.email}</span></p>
        {(error || profileError) && <Alert variant="danger" title={error || profileError || ''} />}
        <FormField label="Workspace name" required>{field => <Input {...field} autoFocus size="lg" maxLength={80} placeholder="My workspace" value={form.workspaceName} disabled={saving} onChange={e => update({ workspaceName: e.target.value })} />}</FormField>
        <Button type="submit" fullWidth loading={saving} disabled={saving || !form.workspaceName.trim()}>Open workspace</Button>
        <Button variant="text" disabled={saving} onClick={() => { void signOut().catch(() => setError('Could not sign out. Please try again.')) }}>Use another account</Button>
        <GuestButton disabled={saving} />
      </form> : <CreateAccountStep form={form} update={update} authedUser={null} onAuthenticated={() => {}} />}
      </div>
    </div>
  </OnboardingLayout>
}
