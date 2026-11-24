import { useId, useState } from 'react'
import type { FormEvent, InputHTMLAttributes } from 'react'
import { Link, useNavigate } from '@/lib/router-compat'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { Wordmark, GoogleIcon } from '@/components/branding'
import { useToast } from '@/components/feedback'
import { signInWithGoogle, signInWithPassword, authErrorMessage, AuthCancelledError } from '@/lib/auth/auth-service'
import { cn } from '@/lib/utils'
import { PublicActionButton } from '@/views/public/ui'
import { PixelPool } from '@/views/public/pixel/pixel-pool'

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

/** Label, field and error message, wired together for assistive tech. */
function Field({
  label,
  error,
  reveal,
  ...input
}: { label: string; error?: string; reveal?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const id = useId()
  const errorId = `${id}-error`
  const [shown, setShown] = useState(false)
  const type = reveal ? (shown ? 'text' : 'password') : input.type

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[14px] font-medium text-[var(--l-paper)]">
        {label}
      </label>
      <div className="l-input pr-1.5" aria-invalid={error ? true : undefined}>
        <input
          {...input}
          id={id}
          type={type}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="h-full min-w-0 flex-1 bg-transparent pl-4 pr-2 outline-none placeholder:text-[var(--l-dim)] disabled:cursor-not-allowed disabled:opacity-60"
        />
        {reveal && (
          <button
            type="button"
            onClick={() => setShown((v) => !v)}
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            className="l-tr flex size-10 flex-none items-center justify-center rounded-[9px] text-[var(--l-soft)] hover:bg-[oklch(100%_0_0/0.06)] hover:text-[var(--l-paper)]"
          >
            {shown ? <EyeOff aria-hidden className="size-[18px]" strokeWidth={1.75} /> : <Eye aria-hidden className="size-[18px]" strokeWidth={1.75} />}
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-[14px] text-[var(--l-rose)]">
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Sign-in for returning users. New accounts are created in the /onboarding funnel (which reuses the
 * same auth service), so this page has no sign-up form — only sign-in + "Continue with Google".
 * On success we go to /app; the /app guard sends anyone who hasn't finished onboarding to resume it.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const { toast } = useToast()

  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [isFormLoading, setIsFormLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const busy = isGoogleLoading || isFormLoading

  function onSignedIn(displayName: string) {
    toast({ title: 'Signed in', description: `Welcome back, ${displayName}.`, variant: 'success' })
    navigate('/app')
  }

  async function handleGoogleSignIn() {
    setError(null)
    setIsGoogleLoading(true)
    try {
      const result = await signInWithGoogle()
      onSignedIn(result.user.name)
    } catch (err) {
      if (err instanceof AuthCancelledError) return
      setError('Something went wrong signing you in. Please try again.')
    } finally {
      setIsGoogleLoading(false)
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
      setError(authErrorMessage(err, 'Incorrect email or password. Please try again.'))
    } finally {
      setIsFormLoading(false)
    }
  }

  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col items-center justify-center px-4 pb-[max(14rem,26vh)] pt-20 sm:px-6">
      {/* The light rises from the bottom of the page, through the page's own squares, below the form. */}
      <PixelPool shape="rise" span={1.1} focus={[0.5, 0.86]} strength={1} className="absolute inset-x-0 bottom-0 -z-10 h-[max(11rem,21vh)] w-full" />

      <Link
        to="/"
        className="l-link absolute left-4 top-5 inline-flex items-center gap-1.5 rounded-md px-1 py-1 text-[14px] font-medium sm:left-6 sm:top-6"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to site
      </Link>

      <div className="flex w-full max-w-[420px] flex-col items-center">
        <Link to="/" className="w-fit rounded-md" aria-label="Recall home">
          <Wordmark size="lg" />
        </Link>

        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <h1 className="text-[clamp(2.25rem,1.8rem+1.6vw,2.75rem)] font-medium leading-[1.02] tracking-[-0.04em]">Sign in to Recall</h1>
          <p className="text-[16px] text-[var(--l-mute)]">Sign in to access your workspace.</p>
        </div>

        <div className="l-card mt-10 flex w-full flex-col gap-5 p-5 sm:p-6">
          {error && (
            <div role="alert" data-kind="risk" className="rounded-[var(--l-r-field)] bg-[color-mix(in_oklch,var(--l-rose)_12%,transparent)] px-4 py-3 text-[14.5px] leading-[1.5] text-[var(--l-paper)] shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--l-rose)_35%,transparent)]">
              {error}
            </div>
          )}

          <PublicActionButton
            variant="secondary"
            size="lg"
            className="w-full"
            loading={isGoogleLoading}
            disabled={busy}
            onClick={handleGoogleSignIn}
            leftIcon={<GoogleIcon />}
          >
            {isGoogleLoading ? 'Signing in…' : 'Continue with Google'}
          </PublicActionButton>

          <div className="flex items-center gap-3 text-[13px] text-[var(--l-soft)]" role="separator" aria-label="or">
            <span className="h-px flex-1 bg-[var(--l-line)]" />
            or
            <span className="h-px flex-1 bg-[var(--l-line)]" />
          </div>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
            <Field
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

            <Field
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

            <PublicActionButton type="submit" size="lg" className={cn('mt-1 w-full')} loading={isFormLoading} disabled={busy}>
              {isFormLoading ? 'Signing in…' : 'Sign in'}
            </PublicActionButton>
          </form>
        </div>

        <p className="mt-6 text-center text-[14px] text-[var(--l-soft)]">
          Don't have an account?{' '}
          <button
            type="button"
            className="l-underline rounded-sm font-medium text-[var(--l-paper)] disabled:opacity-60"
            onClick={() => navigate('/onboarding')}
            disabled={busy}
          >
            Create one
          </button>
        </p>
      </div>
    </div>
  )
}
