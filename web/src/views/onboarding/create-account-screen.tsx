import { useState, type FormEvent } from 'react'
import { Link } from '@/lib/router-compat'
import { signInWithGoogle, signUpWithPassword, authErrorMessage, AuthCancelledError } from '@/lib/auth/auth-service'
import { PublicActionButton } from '@/views/public/ui'
import { AuthField, AuthShell, FormAlert, GoogleButton, OrDivider } from '@/views/public/auth-shell'
import { assessPassword, hasErrors, isValidEmail } from './validation'

interface FieldErrors {
  email?: string
  password?: string
}

/**
 * Sign-up, screen 1: create the account with Google or an email + password, nothing else. The name
 * comes on the next screen (prefilled for Google). On success the button stays busy: OnboardingPage
 * moves on as soon as the auth state has the new user.
 */
export function CreateAccountScreen() {
  const [googleLoading, setGoogleLoading] = useState(false)
  const [formLoading, setFormLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const busy = googleLoading || formLoading

  async function handleGoogle() {
    setError(null)
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
    } catch (err) {
      setGoogleLoading(false)
      if (err instanceof AuthCancelledError) return
      setError('Something went wrong signing you in. Please try again.')
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const next: FieldErrors = {}
    if (!email.trim()) next.email = 'Email is required.'
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.'
    if (!password) next.password = 'Choose a password.'
    else if (!assessPassword(password).acceptable) next.password = 'Use at least 6 characters.'
    setErrors(next)
    if (hasErrors(next)) return

    setError(null)
    setFormLoading(true)
    try {
      await signUpWithPassword({ email: email.trim(), password })
    } catch (err) {
      setFormLoading(false)
      setError(authErrorMessage(err, "Couldn't create your account. Please try again."))
    }
  }

  return (
    <AuthShell
      title="Your meetings, remembered."
      subtitle="Create your Recall account"
      terms
      below={
        <>
          Already have an account?{' '}
          <Link to="/login" className="l-underline rounded-sm font-medium text-[var(--l-paper)]">
            Sign in
          </Link>
        </>
      }
    >
      {error && <FormAlert>{error}</FormAlert>}

      <GoogleButton loading={googleLoading} disabled={busy} onClick={handleGoogle} />

      <OrDivider />

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          required
          error={errors.email}
          value={email}
          disabled={busy}
          onChange={(e) => {
            setEmail(e.target.value)
            setErrors((current) => ({ ...current, email: undefined }))
          }}
        />

        <AuthField
          label="Password"
          reveal
          autoComplete="new-password"
          placeholder="At least 6 characters"
          required
          error={errors.password}
          value={password}
          disabled={busy}
          onChange={(e) => {
            setPassword(e.target.value)
            setErrors((current) => ({ ...current, password: undefined }))
          }}
        />

        <PublicActionButton type="submit" size="lg" className="mt-1 h-[46px] w-full text-[15px]" loading={formLoading} disabled={busy}>
          {formLoading ? 'Creating account…' : 'Create account'}
        </PublicActionButton>
      </form>
    </AuthShell>
  )
}
