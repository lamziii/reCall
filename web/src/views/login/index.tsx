import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from '@/lib/router-compat'
import { useToast } from '@/components/feedback'
import { useAuth } from '@/lib/auth/auth-context'
import { signInWithGoogle, signInWithPassword, authErrorMessage, AuthCancelledError } from '@/lib/auth/auth-service'
import { useUserProfile } from '@/data/live/use-user-profile'
import { PublicActionButton } from '@/views/public/ui'
import { AuthField, AuthShell, FormAlert, GoogleButton, OrDivider } from '@/views/public/auth-shell'

interface FieldErrors {
  email?: string
  password?: string
}

function validate(fields: { email: string; password: string }): FieldErrors {
  const errors: FieldErrors = {}
  if (!fields.email.trim()) errors.email = 'Email is required.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) errors.email = 'Enter a valid email address.'
  if (!fields.password) errors.password = 'Password is required.'
  return errors
}

/**
 * Sign-in for returning users. New accounts are created in the /onboarding flow (which reuses the
 * same auth service), so this page has no sign-up form — only sign-in + "Continue with Google".
 *
 * Leaving this page is driven by the auth state, not by the sign-in call returning: once Recall
 * knows who you are (and whether you finished onboarding) we go to /app or /onboarding. Navigating
 * straight after the popup raced the auth state, so the /app guard sometimes still saw nobody signed
 * in and bounced back here, where nothing moved on. This also covers returning from the Google
 * redirect fallback and opening /login while already signed in.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { user, loading: authLoading } = useAuth()
  const { loading: profileLoading, onboardingCompleted } = useUserProfile()

  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isFormLoading, setIsFormLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const busy = isGoogleLoading || isFormLoading

  useEffect(() => {
    if (authLoading || !user || profileLoading) return
    navigate(onboardingCompleted ? '/app' : '/onboarding', { replace: true })
  }, [authLoading, user, profileLoading, onboardingCompleted, navigate])

  // The button keeps its "Signing in…" state until the effect above takes us away.
  function onSignedIn(displayName: string) {
    toast({ title: 'Signed in', description: `Welcome back, ${displayName}.`, variant: 'success' })
  }

  async function handleGoogleSignIn() {
    setError(null)
    setIsGoogleLoading(true)
    try {
      const result = await signInWithGoogle()
      onSignedIn(result.user.name)
    } catch (err) {
      setIsGoogleLoading(false)
      if (err instanceof AuthCancelledError) return
      setError('Something went wrong signing you in. Please try again.')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const errors = validate({ email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setError(null)
    setIsFormLoading(true)
    try {
      const result = await signInWithPassword(email, password)
      onSignedIn(result.user.name)
    } catch (err) {
      setIsFormLoading(false)
      setError(authErrorMessage(err, 'Incorrect email or password. Please try again.'))
    }
  }

  return (
    <AuthShell
      title="Your meetings, remembered."
      subtitle="Sign in to your Recall account"
      terms
      below={
        <>
          Don't have an account?{' '}
          <Link to="/onboarding" className="l-underline rounded-sm font-medium text-[var(--l-paper)]">
            Create one
          </Link>
        </>
      }
    >
      {error && <FormAlert>{error}</FormAlert>}

      <GoogleButton loading={isGoogleLoading} disabled={busy} onClick={handleGoogleSignIn} />

      <OrDivider />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          error={fieldErrors.email}
          value={email}
          disabled={busy}
          onChange={(e) => {
            setEmail(e.target.value)
            setFieldErrors((current) => ({ ...current, email: undefined }))
          }}
        />

        <AuthField
          label="Password"
          reveal
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          error={fieldErrors.password}
          value={password}
          disabled={busy}
          onChange={(e) => {
            setPassword(e.target.value)
            setFieldErrors((current) => ({ ...current, password: undefined }))
          }}
        />

        <PublicActionButton type="submit" size="lg" className="mt-1 h-[46px] w-full text-[15px]" loading={isFormLoading} disabled={busy}>
          {isFormLoading ? 'Signing in…' : 'Sign in'}
        </PublicActionButton>
      </form>
    </AuthShell>
  )
}
