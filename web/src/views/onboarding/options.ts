/**
 * Static option lists for sign-up. Kept out of the Firestore layer so they can be unit-tested and
 * reused. Values are stable machine codes we persist; labels are display-only.
 */

export interface OnboardingOption {
  value: string
  label: string
}

/**
 * The four languages Recall officially supports (mirror of
 * firebase/functions/src/transcription/supported-languages.ts and
 * frontend/src/data/live/transcription-languages.ts). Do NOT add a fifth — transcription only
 * supports these four. Labels are native names. Sign-up detects one from the browser.
 */
export const LANGUAGE_OPTIONS: OnboardingOption[] = [
  { value: 'en', label: 'English' },
  { value: 'sq', label: 'Shqip' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
]

export const SUPPORTED_LANGUAGE_CODES = LANGUAGE_OPTIONS.map((o) => o.value)

export function languageLabel(code: string): string {
  return LANGUAGE_OPTIONS.find((o) => o.value === code)?.label ?? code
}

export type InviteRole = 'admin' | 'member'
