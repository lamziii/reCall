/**
 * Configuration-driven step list for the first-run product tour. Editing copy or reordering steps
 * is a data change here — no layout code changes. Each step's media starts as a themed placeholder
 * preview (see components/onboarding/onboarding-previews.tsx); swap `media` to a video later:
 *
 *   media: { type: 'video', src: '/onboarding/record-session.webm', poster: '/onboarding/record-session.jpg' }
 *
 * Video assets live in `frontend/public/onboarding/`.
 */

/** Bump when the tour changes materially. Stored on the profile as `tutorial_version`. */
export const ONBOARDING_VERSION = 2

export type PlaceholderKind = 'welcome' | 'record' | 'extract' | 'connected' | 'ask'

export interface OnboardingMediaSpec {
  type: 'placeholder' | 'image' | 'video'
  /** Placeholder preview to render when type === 'placeholder'. */
  placeholder?: PlaceholderKind
  /** Asset URL for image/video. */
  src?: string
  /** Poster frame for video. */
  poster?: string
  alt: string
  /** width / height, e.g. 16 / 9. Defaults to 16/9. */
  aspectRatio?: number
}

export interface OnboardingStep {
  id: string
  title: string
  description: string
  helper?: string
  media: OnboardingMediaSpec
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  { id: 'sidebar', title: 'Your workspace starts here.', description: 'This is your sidebar. Move between meetings, notes, tasks, and projects. Settings and help are always at the bottom.', helper: 'A quick look around. Skip anytime and replay from Help.', media: { type: 'placeholder', placeholder: 'welcome', alt: '' } },
  { id: 'search', title: 'Find your way back.', description: 'Search your workspace or jump to a page from here. Press ⌘K on Mac or Ctrl+K on Windows to open search anytime.', media: { type: 'placeholder', placeholder: 'connected', alt: '' } },
  { id: 'content', title: 'Space to make progress.', description: 'Your work lives here. Write a note, organize tasks, or connect them to a project. Guest workspaces contain sample data, with changes kept in this browser.', media: { type: 'placeholder', placeholder: 'connected', alt: '' } },
  { id: 'create', title: 'Start something new.', description: 'Use the plus button to create a note, task, project, or meeting. You can start small and organize as you go.', media: { type: 'placeholder', placeholder: 'record', alt: '' } },
  { id: 'ai', title: 'A beta, with a clear boundary.', description: 'AI chat, transcription, and automatic summaries are not available yet. Recall is actively being developed, and we are seeking investment to fund AI processing.', helper: 'You’re ready to explore. Thanks for helping shape Recall.', media: { type: 'placeholder', placeholder: 'ask', alt: '' } },
]
