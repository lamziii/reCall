import { exitGuest, isGuestSession } from '@/lib/beta'
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  sendEmailVerification,
  reload,
  multiFactor,
  TotpMultiFactorGenerator,
  type TotpSecret,
  type User,
} from 'firebase/auth'
import { getFirebaseAuth } from '@/lib/firebase/auth'
import { forceDemoMode } from '@/lib/firebase/config'

export interface AuthUser {
  id: string
  name: string
  email: string
  photoURL?: string
}

export interface AuthResult {
  user: AuthUser
}

export class AuthCancelledError extends Error {
  constructor() {
    super('Sign-in was cancelled.')
    this.name = 'AuthCancelledError'
  }
}

/** The synthetic user used in demo mode (VITE_RECALL_DEMO=true) — no real auth. */
export const DEMO_USER: AuthUser = { id: 'demo-user', name: 'Guest', email: 'Local sample workspace' }

export function toAuthUser(user: User): AuthUser {
  return {
    id: user.uid,
    name: user.displayName || user.email?.split('@')[0] || 'Recall User',
    email: user.email ?? '',
    photoURL: user.photoURL ?? undefined,
  }
}

/**
 * Re-reads the current user so callers holding onto AuthContext.user (sidebar avatar, Settings)
 * reflect an in-app profile edit immediately, without waiting for a full reload. Demo mode has no
 * persisted identity — `demoPatch` is applied in-memory only, on top of the fixed DEMO_USER.
 */
export async function refreshAuthUser(demoPatch?: Partial<AuthUser>): Promise<AuthUser | null> {
  if (forceDemoMode) return demoPatch ? { ...DEMO_USER, ...demoPatch } : DEMO_USER
  const user = getFirebaseAuth().currentUser
  if (!user) return null
  await reload(user)
  return toAuthUser(user)
}

// Errors that mean "the user closed the popup" — treated as a cancel, not a failure.
const CANCEL_CODES = new Set([
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/user-cancelled',
])

export async function signInWithGoogle(): Promise<AuthResult> {
  if (forceDemoMode) {
    await new Promise((r) => setTimeout(r, 400))
    return { user: DEMO_USER }
  }

  const auth = getFirebaseAuth()
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    const cred = await signInWithPopup(auth, provider)
    return { user: toAuthUser(cred.user) }
  } catch (err) {
    const code = (err as { code?: string }).code ?? ''
    if (CANCEL_CODES.has(code)) throw new AuthCancelledError()
    // Popups are commonly blocked; fall back to a full-page redirect. This navigates away,
    // so the returned promise never resolves — the redirect result is picked up on reload.
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, provider)
      return new Promise<AuthResult>(() => {})
    }
    throw err
  }
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  if (!email || !password) throw new Error('Email and password are required.')
  if (forceDemoMode) {
    await new Promise((r) => setTimeout(r, 400))
    return { user: { ...DEMO_USER, email, name: email.split('@')[0] || DEMO_USER.name } }
  }
  const cred = await signInWithEmailAndPassword(getFirebaseAuth(), email, password)
  return { user: toAuthUser(cred.user) }
}

/**
 * Creates an email/password account, sets the display name, and stashes the workspace name the user
 * typed so bootstrapWorkspace can apply it once. The users/{uid} profile + workspace are created
 * idempotently on first entry to /app (WorkspaceProvider → bootstrapWorkspace).
 */
export async function signUpWithPassword(params: { name: string; email: string; password: string; workspaceName?: string }): Promise<AuthResult> {
  const { name, email, password, workspaceName } = params
  if (!email || !password) throw new Error('Email and password are required.')
  const cleanName = name.trim() || email.split('@')[0]
  if (typeof window !== 'undefined' && workspaceName?.trim()) {
    try { window.localStorage.setItem('recall:pending-workspace-name', workspaceName.trim()) } catch { /* optional */ }
  }
  if (forceDemoMode) {
    await new Promise((r) => setTimeout(r, 400))
    return { user: { ...DEMO_USER, email, name: cleanName } }
  }
  const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password)
  await updateProfile(cred.user, { displayName: cleanName })
  return { user: { id: cred.user.uid, name: cleanName, email: cred.user.email ?? email, photoURL: cred.user.photoURL ?? undefined } }
}

/** Maps a Firebase Auth error code to a short, user-safe message for the login/sign-up form. */
export function authErrorMessage(err: unknown, fallback: string): string {
  const code = err && typeof err === 'object' && 'code' in err ? err.code : ''
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/weak-password':
      return 'Choose a stronger password (at least 6 characters).'
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please try again.'
    case 'auth/user-not-found':
      return 'No account found for this email.'
    case 'auth/network-request-failed':
      return "Couldn't reach the server. Check your connection and try again."
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.'
    case 'auth/unauthorized-domain':
    case 'auth/operation-not-allowed':
      return 'This sign-in method is unavailable here. Try email sign-in or contact support.'
    default:
      return fallback
  }
}

export async function signOutUser(): Promise<void> {
  if (isGuestSession()) { exitGuest(); return }
  if (forceDemoMode) return
  await signOut(getFirebaseAuth())
}

// ---- Account security (email verification + 2FA) ----------------------------

/** The provider the current user signed in with, for onboarding branching. */
export function currentAuthProvider(): 'google' | 'password' | null {
  if (forceDemoMode) return 'password'
  const u = getFirebaseAuth().currentUser
  if (!u) return null
  const ids = u.providerData.map((p) => p.providerId)
  if (ids.includes('google.com')) return 'google'
  if (ids.includes('password')) return 'password'
  return null
}

/** True when the signed-in user's email is verified (Google accounts are verified by the provider). */
export function isEmailVerified(): boolean {
  if (forceDemoMode) return true
  return getFirebaseAuth().currentUser?.emailVerified ?? false
}

/** Sends a verification email to the current user. No-op in demo mode. */
export async function sendVerificationEmail(): Promise<void> {
  if (forceDemoMode) return
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error('You need to be signed in to verify your email.')
  await sendEmailVerification(user)
}

/** Re-fetches the user record and returns the fresh emailVerified flag. */
export async function refreshEmailVerified(): Promise<boolean> {
  if (forceDemoMode) return true
  const user = getFirebaseAuth().currentUser
  if (!user) return false
  await reload(user)
  return user.emailVerified
}

/** Thrown when TOTP 2FA can't be started because the project hasn't enabled Identity Platform /
 *  multi-factor auth in the Firebase Console. The UI maps this to a "pending configuration" state. */
export class TwoFactorUnavailableError extends Error {
  constructor() {
    super('Two-factor authentication is not enabled for this project yet.')
    this.name = 'TwoFactorUnavailableError'
  }
}

export interface TotpEnrollmentStart {
  secret: TotpSecret
  /** The shared secret key the user can type into their authenticator app manually. */
  sharedSecretKey: string
  /** otpauth:// URI (for a QR code or "open in app" link). */
  otpauthUri: string
}

/**
 * Begins real TOTP 2FA enrollment. Requires the project to have Identity Platform + multi-factor
 * enabled (a Firebase Console / GCP change that can't be made from the repo). When that isn't
 * configured, Firebase rejects `generateSecret` — we surface TwoFactorUnavailableError so the UI
 * can honestly mark 2FA "pending configuration" instead of faking an enabled state.
 */
export async function startTotpEnrollment(accountName: string): Promise<TotpEnrollmentStart> {
  if (forceDemoMode) throw new TwoFactorUnavailableError()
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error('You need to be signed in to set up two-factor authentication.')
  try {
    const session = await multiFactor(user).getSession()
    const secret = await TotpMultiFactorGenerator.generateSecret(session)
    return {
      secret,
      sharedSecretKey: secret.secretKey,
      otpauthUri: secret.generateQrCodeUrl(accountName || user.email || 'Recall', 'Recall'),
    }
  } catch (err) {
    const code = (err as { code?: string }).code ?? ''
    // operation-not-allowed / admin-restricted-operation ⇒ MFA/Identity Platform not enabled.
    if (code.includes('operation-not-allowed') || code.includes('admin-restricted') || code.includes('unsupported')) {
      throw new TwoFactorUnavailableError()
    }
    throw err
  }
}

/** Completes TOTP enrollment with the 6-digit code from the user's authenticator app. */
export async function finalizeTotpEnrollment(secret: TotpSecret, verificationCode: string): Promise<void> {
  const user = getFirebaseAuth().currentUser
  if (!user) throw new Error('You need to be signed in to finish setting up two-factor authentication.')
  const assertion = TotpMultiFactorGenerator.assertionForEnrollment(secret, verificationCode.trim())
  await multiFactor(user).enroll(assertion, 'Authenticator app')
}

/**
 * Subscribes to auth state. In demo mode there is no Firebase — immediately reports the demo user.
 *
 * For a real session we force-refresh the ID token on each change. Firebase caches the signed-in
 * user in the browser and does NOT revoke that token when the account is deleted/disabled in the
 * console, so a stale session would otherwise boot a dead account (→ "couldn't open workspace").
 * If the refresh fails because the account is gone, we sign out and report null so the app lands on
 * a clean /login. Network/transient errors keep the cached user (don't lock a valid user out).
 */
export function subscribeToAuth(cb: (user: AuthUser | null) => void): () => void {
  if (forceDemoMode) {
    cb(DEMO_USER)
    return () => {}
  }
  const auth = getFirebaseAuth()
  let active = true
  let generation = 0
  const unsubscribe = onAuthStateChanged(auth, async (user) => {
    const current = ++generation
    const isCurrent = () => active && current === generation && auth.currentUser === user
    if (!user) {
      if (isCurrent()) cb(null)
      return
    }
    try {
      await user.getIdToken(true) // Preserve deleted/disabled-account detection during hydration.
      if (isCurrent()) cb(toAuthUser(user))
    } catch (err) {
      if (!isCurrent()) return
      const code = (err as { code?: string }).code ?? ''
      const invalidAccount =
        code.startsWith('auth/user-') || code === 'auth/invalid-user-token' || code === 'auth/token-expired' || code === 'auth/invalid-credential'
      if (invalidAccount) {
        await signOut(auth).catch(() => {})
        if (isCurrent()) cb(null)
      } else {
        cb(toAuthUser(user)) // offline/transient — trust the cached user
      }
    }
  })
  return () => {
    active = false
    generation++
    unsubscribe()
  }
}

// Consume redirect errors once, including under React StrictMode. Firebase restores the user
// through the same auth observer used by popup/password sign-in; forms never publish auth state.
let redirectResult: Promise<void> | undefined
export function finishRedirectSignIn(): Promise<void> {
  if (forceDemoMode) return Promise.resolve()
  return redirectResult ??= getRedirectResult(getFirebaseAuth()).then(() => {})
}
