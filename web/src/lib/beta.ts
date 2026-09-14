/** Public beta capabilities. */
export const AI_AVAILABLE = true
/** Thrown when AI_AVAILABLE is off (kill switch). Not shown in normal operation. */
export const AI_BETA_MESSAGE = 'AI features are temporarily unavailable. Please try again shortly.'
/** Shown contextually the first time someone interacts with Recall AI. */
export const AI_BETA_NOTICE = 'Recall AI is in Beta. Responses may occasionally be incomplete or inaccurate.'
export const GUEST_KEY = 'recall:guest'
export function isGuestSession(): boolean {
  try { return typeof window !== 'undefined' && window.sessionStorage.getItem(GUEST_KEY) === 'true' } catch { return false }
}
export async function enterGuest(): Promise<void> {
  const { getWorkspaceData, saveWorkspaceData } = await import('@/data/workspace-repository')
  if (!getWorkspaceData()) {
    const { generateSampleWorkspace } = await import('@/data/sample/generate-sample-workspace')
    const sample = generateSampleWorkspace('guest-beta')
    sample.workspace.name = 'Sample workspace'
    saveWorkspaceData(sample)
  }
  window.sessionStorage.setItem(GUEST_KEY, 'true')
  // Reload deliberately: all data stores choose their backend once, before mounting.
  window.location.assign('/app')
}
export function exitGuest(): void {
  window.sessionStorage.removeItem(GUEST_KEY)
  window.location.assign('/login')
}
