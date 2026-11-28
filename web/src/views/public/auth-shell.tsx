import { useId, useState } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { Link } from '@/lib/router-compat'
import { ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { Wordmark, GoogleIcon } from '@/components/branding'
import { PixelPool } from './pixel/pixel-pool'
import { PublicActionButton, Squares } from './ui'

/**
 * The frame shared by /login and the sign-up flow: wordmark, a two-tone heading, one card, and the
 * pixel light rising from the bottom. The light's band takes whatever height the form leaves, and
 * short screens (max-height 760px) tighten every gap, so the page fits one screen without scrolling.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  below,
  terms = false,
}: {
  title: string
  subtitle: string
  /** The card's contents. */
  children: ReactNode
  /** Links under the card ("Don't have an account?"). */
  below?: ReactNode
  /** Show the terms note (screens that create or sign in to an account). */
  terms?: boolean
}) {
  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col items-center justify-center px-4 pb-[clamp(2.5rem,calc(100dvh_-_45rem),9rem)] pt-14 sm:px-6 [@media(max-height:760px)]:pt-12">
      <PixelPool shape="rise" span={1.1} focus={[0.5, 0.86]} strength={1} className="absolute inset-x-0 bottom-0 -z-10 h-[clamp(2.5rem,calc(100dvh_-_45rem),9rem)] w-full" />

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

        <h1 className="mt-8 [@media(max-height:760px)]:mt-6 w-screen max-w-[34rem] text-balance px-4 text-center text-[clamp(1.25rem,1.15rem+0.4vw,1.375rem)] font-semibold leading-[1.3] tracking-[-0.02em]">
          <span className="block">{title}</span>
          <span className="block text-[oklch(98%_0.001_260/0.56)]">{subtitle}</span>
        </h1>

        <div className="l-card mt-8 [@media(max-height:760px)]:mt-6 flex w-full flex-col gap-5 p-5 sm:p-6">{children}</div>

        {below && <div className="mt-6 [@media(max-height:760px)]:mt-4 text-center text-[14px] text-[var(--l-soft)]">{below}</div>}

        {terms && (
          <p className="mt-6 [@media(max-height:760px)]:mt-4 w-full max-w-[400px] text-balance text-center text-[13px] leading-[1.55] text-[var(--l-soft)]">
            By continuing, you acknowledge that you understand and agree to the{' '}
            <a href="#" className="l-underline hover:text-[var(--l-paper)]">
              Terms &amp; Conditions
            </a>{' '}
            and{' '}
            <a href="#" className="l-underline hover:text-[var(--l-paper)]">
              Privacy Policy
            </a>
            .
          </p>
        )}
      </div>
    </div>
  )
}

/** Full-screen wait in the same world (auth resolving, loading the user's setup). */
export function AuthLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-[var(--l-soft)]" role="status" aria-label="Loading">
      <Squares />
    </div>
  )
}

/** "Continue with Google" — dark, so it sits with the fields rather than competing with the main action. */
export function GoogleButton({ loading, disabled, onClick }: { loading: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <PublicActionButton
      variant="secondary"
      size="lg"
      className="h-[46px] w-full bg-[var(--l-ink)] text-[15px] shadow-[inset_0_0_0_1px_var(--l-line-2)] hover:bg-[var(--l-ink-3)]"
      loading={loading}
      disabled={disabled}
      onClick={onClick}
      leftIcon={<GoogleIcon />}
    >
      {loading ? 'Signing in…' : 'Continue with Google'}
    </PublicActionButton>
  )
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-[13px] text-[var(--l-soft)]" role="separator" aria-label="or">
      <span className="h-px flex-1 bg-[var(--l-line)]" />
      or
      <span className="h-px flex-1 bg-[var(--l-line)]" />
    </div>
  )
}

/** A problem the user needs to see before trying again. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      data-kind="risk"
      className="rounded-[var(--l-r-field)] bg-[color-mix(in_oklch,var(--l-rose)_12%,transparent)] px-4 py-3 text-[14.5px] leading-[1.5] text-[var(--l-paper)] shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--l-rose)_35%,transparent)]"
    >
      {children}
    </div>
  )
}

/** Label, field and error message, wired together for assistive tech. */
export function AuthField({
  label,
  error,
  hint,
  reveal,
  ...input
}: { label: string; error?: string; hint?: string; reveal?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const id = useId()
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const [shown, setShown] = useState(false)
  const type = reveal ? (shown ? 'text' : 'password') : input.type
  const describedBy = error ? errorId : hint ? hintId : undefined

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
          aria-describedby={describedBy}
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
      {error ? (
        <p id={errorId} className="text-[14px] text-[var(--l-rose)]">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-[13px] text-[var(--l-soft)]">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
