/** Public beta capabilities. AI stays off until funding and end-to-end verification. */
export const AI_AVAILABLE = false
export const AI_BETA_MESSAGE = 'AI features are not available in this beta. We are actively developing Recall and seeking investment to fund AI processing.'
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
