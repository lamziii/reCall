import { BetaNotice, GuestButton } from '@/components/beta/beta-notice'
import { sendPasswordResetEmail } from 'firebase/auth'
import { getFirebaseAuth } from '@/lib/firebase/auth'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from '@/lib/router-compat'
import { ArrowLeft } from '@/components/icons'
import { Wordmark, GoogleIcon } from '@/components/branding'
import { Button } from '@/components/ui/button'
import { Alert, useToast } from '@/components/feedback'
import { Divider } from '@/components/data-display'
import { FormField, Input, PasswordInput } from '@/components/forms'
import { H2, Body, Caption } from '@/components/typography'
import { signInWithGoogle, signInWithPassword, authErrorMessage, AuthCancelledError } from '@/lib/auth/auth-service'
import { useAuth } from '@/lib/auth/auth-context'
import { useLocation } from '@/lib/router-compat'
import { authReturnTo, authRoute } from '@/lib/auth/return-to'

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
 * Sign-in for returning users. New accounts are created in the /onboarding funnel (which reuses the
 * same auth service), so this page has no sign-up form — only sign-in + "Continue with Google".
 * On success we go to /app; the /app guard sends anyone who hasn't finished onboarding to resume it.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { error: redirectError } = useAuth()
  const location = useLocation()

  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isFormLoading, setIsFormLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const busy = isGoogleLoading || isFormLoading

  function onSignedIn(displayName: string) {
    toast({ title: 'Signed in', description: `Welcome back, ${displayName}.`, variant: 'success' })
    // RedirectIfAuthed owns navigation after both auth and profile state resolve.
  }

  async function handleGoogleSignIn() {
    if (busy) return
    setError(null)
    setIsGoogleLoading(true)
    try {
      const result = await signInWithGoogle()
      onSignedIn(result.user.name)
    } catch (err) {
      if (err instanceof AuthCancelledError) return
      setError(authErrorMessage(err, 'Something went wrong signing you in. Please try again.'))
    } finally {
      setIsGoogleLoading(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const errors = validate({ email, password })
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setError(null)
    setIsFormLoading(true)
    try {
      const result = await signInWithPassword(email.trim(), password)
      onSignedIn(result.user.name)
    } catch (err) {
      setError(authErrorMessage(err, 'Incorrect email or password. Please try again.'))
    } finally {
      setIsFormLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-bg px-6 py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_50%_38%,rgba(255,255,255,0.035),transparent_70%)]"
      />

      <button
        type="button"
        onClick={() => navigate('/')}
        className="focus-ring absolute left-6 top-6 inline-flex items-center gap-1.5 rounded-md text-small text-muted-foreground transition-fast hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to site
      </button>

      <div className="flex w-full max-w-[960px] flex-col items-center gap-7 rounded-2xl border border-border bg-surface/60 p-8 lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-x-16 lg:p-10">
        <a href="/" className="focus-ring w-fit rounded-md lg:col-start-1" aria-label="Recall home">
          <Wordmark size="lg" />
        </a>

        <div className="flex flex-col items-center gap-3 text-center lg:col-start-1 lg:items-start lg:text-left">
          <H2>Sign in to Recall</H2>
          <Body className="text-muted-foreground">Your notes, meetings, and next steps — all here.</Body>
        </div>

        <div className="lg:col-start-1"><BetaNotice /></div>
        <div className="flex w-full flex-col gap-4 lg:col-start-2 lg:row-start-1 lg:row-span-4">
          {(error || redirectError) && <Alert variant="danger" title={error || redirectError || ''} className="text-left" />}

          <Button
            variant="secondary"
            fullWidth
            loading={isGoogleLoading}
            disabled={busy}
            onClick={handleGoogleSignIn}
            leftIcon={!isGoogleLoading && <GoogleIcon />}
            className="h-[52px] border-black/10 bg-foreground text-body text-inverse-foreground hover:bg-foreground/90 active:bg-foreground/80"
          >
            {isGoogleLoading ? 'Signing in…' : 'Continue with Google'}
          </Button>

          <Divider label="or" />

          <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <FormField label="Email" error={fieldErrors.email} required>
              {(field) => (
                <Input
                  {...field}
                  type="email"
                  size="lg"
                  autoComplete="email"
                  placeholder="john@example.com"
                  error={field['aria-invalid']}
                  value={email}
                  disabled={busy}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setFieldErrors((current) => ({ ...current, email: undefined }))
                  }}
                />
              )}
            </FormField>

            <FormField label="Password" error={fieldErrors.password} required>
              {(field) => (
                <PasswordInput
                  {...field}
                  size="lg"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  error={field['aria-invalid']}
                  value={password}
                  disabled={busy}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setFieldErrors((current) => ({ ...current, password: undefined }))
                  }}
                />
              )}
            </FormField>

            <Button type="submit" fullWidth loading={isFormLoading} disabled={busy} className="h-[52px] text-body">
              {isFormLoading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <Button variant="text" disabled={busy} onClick={async () => {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setFieldErrors({ email: 'Enter your email above to reset your password.' }); return }
            setIsFormLoading(true); setError(null)
            try { await sendPasswordResetEmail(getFirebaseAuth(), email.trim()); toast({ title: 'Check your email', description: 'If an account exists, you’ll receive a password reset link.' }) }
            catch (err) { setError(authErrorMessage(err, 'Could not send a reset email. Please try again.')) }
            finally { setIsFormLoading(false) }
          }}>Forgot password?</Button>
          <GuestButton disabled={busy} />
          <Caption className="text-center text-subtle-foreground">
            Don't have an account?{' '}
            <button
              type="button"
              className="focus-ring rounded-sm font-medium text-foreground hover:underline"
              onClick={() => navigate(authRoute('/onboarding', authReturnTo(location.search)))}
              disabled={busy}
            >
              Create one
            </button>
          </Caption>
        </div>
      </div>
    </div>
  )
}
