import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Alert } from '@/components/feedback'
import { FormField, Input } from '@/components/forms'
import { Caption, Label, Small } from '@/components/typography'
import { CodeBlock } from '@/components/data-display/code-block'
import { useAuth } from '@/lib/auth/auth-context'
import {
  currentAuthProvider,
  finalizeTotpEnrollment,
  isEmailVerified,
  refreshEmailVerified,
  sendVerificationEmail,
  startTotpEnrollment,
  TwoFactorUnavailableError,
  type TotpEnrollmentStart,
} from '@/lib/auth/auth-service'
import { useUserProfile } from '@/data/live/use-user-profile'
import { isLiveMode } from '@/data/live/data-mode'
import { updateTwoFactorStatus } from '@/data/live/user-settings'
import type { TwoFactorStatus } from '@/data/live/onboarding'

/**
 * Settings → Account → Security. Moved here from the old sign-up flow so sign-up stays two screens:
 *  1. Email verification, for email/password accounts (Google accounts are already verified).
 *  2. TOTP two-factor: real enrollment. If the Firebase project hasn't enabled Identity Platform /
 *     multi-factor (a Console change), it's saved as "unavailable" — never a false "enabled".
 * See docs/AUTHENTICATION.md.
 */
export function SecuritySection() {
  const { user } = useAuth()
  const { profile } = useUserProfile()
  const [localStatus, setLocalStatus] = useState<TwoFactorStatus | null>(null)
  const status = localStatus ?? profile?.two_factor_status ?? null

  async function handleStatus(next: TwoFactorStatus) {
    setLocalStatus(next)
    if (isLiveMode && user) await updateTwoFactorStatus(user.id, next).catch(() => {})
  }

  return (
    <div className="flex flex-col gap-5 border-t border-border-subtle pt-8">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-4 text-muted-foreground" aria-hidden />
        <Label as="span">Security</Label>
      </div>
      {currentAuthProvider() === 'password' && <EmailVerification email={user?.email ?? ''} />}
      <TwoFactor status={status} accountName={user?.email || user?.name || 'Recall'} onStatus={handleStatus} />
    </div>
  )
}

function EmailVerification({ email }: { email: string }) {
  const [verified, setVerified] = useState(isEmailVerified())
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    setBusy(true)
    setError(null)
    try {
      await sendVerificationEmail()
      setSent(true)
    } catch {
      setError("Couldn't send the verification email. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  async function check() {
    setBusy(true)
    try {
      setVerified(await refreshEmailVerified())
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col">
        <Small className="text-foreground">Email verification</Small>
        <Small className="text-muted-foreground">
          {verified
            ? `${email || 'Your email'} is verified.`
            : sent
              ? 'Sent. Check your inbox, then confirm here.'
              : `Confirm ${email || 'your email'} so you can recover your account.`}
        </Small>
        {error && <Caption className="text-danger">{error}</Caption>}
      </div>
      {verified ? (
        <span className="text-caption text-success">Verified</span>
      ) : (
        <div className="flex items-center gap-2">
          {sent && (
            <Button variant="ghost" size="md" loading={busy} onClick={() => void check()}>
              I've verified
            </Button>
          )}
          <Button variant="secondary" size="md" loading={busy && !sent} onClick={() => void send()}>
            {sent ? 'Resend' : 'Send verification email'}
          </Button>
        </div>
      )}
    </div>
  )
}

function TwoFactor({
  status,
  accountName,
  onStatus,
}: {
  status: TwoFactorStatus | null
  accountName: string
  onStatus: (status: TwoFactorStatus) => void
}) {
  const [enrollment, setEnrollment] = useState<TotpEnrollmentStart | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function setup() {
    setBusy(true)
    setError(null)
    try {
      setEnrollment(await startTotpEnrollment(accountName))
    } catch (err) {
      if (err instanceof TwoFactorUnavailableError) onStatus('unavailable')
      else setError("Couldn't start two-factor setup. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  async function verify() {
    if (!enrollment) return
    setBusy(true)
    setError(null)
    try {
      await finalizeTotpEnrollment(enrollment.secret, code)
      setEnrollment(null)
      setCode('')
      onStatus('enabled')
    } catch {
      setError("That code didn't match. Check your authenticator app and try again.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <Small className="text-foreground">Two-factor authentication</Small>
          <Small className="text-muted-foreground">A time-based code from an authenticator app each time you sign in.</Small>
          {error && <Caption className="text-danger">{error}</Caption>}
        </div>
        {status === 'enabled' ? (
          <span className="text-caption text-success">Enabled</span>
        ) : (
          !enrollment && (
            <Button variant="secondary" size="md" loading={busy} onClick={() => void setup()}>
              Set up authenticator app
            </Button>
          )
        )}
      </div>

      {/* Dev-only heads-up: 2FA needs Firebase Identity Platform (a console change) before enrollment
          can succeed. Compiled out of production builds. */}
      {process.env.NODE_ENV !== 'production' && status !== 'enabled' && (
        <Caption className="rounded-md border border-warning/30 bg-warning-muted px-2.5 py-1.5 text-warning">
          Developer note: two-factor needs Firebase Identity Platform / MFA enabled before setup can succeed. See docs/AUTHENTICATION.md.
        </Caption>
      )}

      {status === 'unavailable' && (
        <Alert
          variant="warning"
          title="Two-factor isn't enabled for this project yet"
          description="An administrator needs to turn on multi-factor authentication in the Firebase Console (Identity Platform). Once that's done, set it up here."
          className="text-left"
        />
      )}

      {enrollment && (
        <div className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-raised p-4">
          <Small className="text-muted-foreground">Add this key to your authenticator app, then enter the 6-digit code it shows.</Small>
          <CodeBlock code={enrollment.sharedSecretKey} />
          <FormField label="6-digit code">
            {(field) => (
              <Input
                {...field}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              />
            )}
          </FormField>
          <div className="flex gap-2">
            <Button size="md" loading={busy} disabled={code.length !== 6} onClick={() => void verify()}>
              Verify and turn on
            </Button>
            <Button size="md" variant="ghost" onClick={() => setEnrollment(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
