import { useLocation } from '@/lib/router-compat'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { AI_BETA_MESSAGE, enterGuest, exitGuest, isGuestSession } from '@/lib/beta'

export function BetaBadge() {
  return <span className="inline-flex shrink-0 items-center rounded-md border border-border px-2 py-0.5 text-[11px] font-medium tracking-wide text-muted-foreground">BETA</span>
}
export function BetaNotice() {
  return <div className="rounded-xl border border-border bg-surface p-4 text-small leading-relaxed text-muted-foreground"><div className="mb-2 flex items-center gap-2 font-medium text-foreground"><BetaBadge /> Early access</div>{AI_BETA_MESSAGE}</div>
}
export function GuestButton({ disabled = false }: { disabled?: boolean }) {
  const [error, setError] = useState(false)
  return <div className="w-full"><Button variant="secondary" fullWidth disabled={disabled} onClick={() => { void enterGuest().catch(() => setError(true)) }}>Continue as Guest</Button><>{error && <p role="alert" className="mt-2 text-small text-danger">Enable browser storage to continue as a guest.</p>}</></div>
}
export function BetaWorkspaceBanner() {
  const guest = isGuestSession()
  const { pathname } = useLocation()
  const detail = pathname.includes('/usage') || pathname.includes('/settings') ? 'Billing and advanced account security are still in beta.' : /\/(people|teams|reviews)(\/|$)/.test(pathname) ? 'Collaboration and invitations are still in beta.' : 'AI unavailable'

  return <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-5 py-2 text-caption text-muted-foreground"><BetaBadge /><span>{guest ? 'Guest · Local sample workspace' : 'Desktop preview'} · {detail}</span>{guest && <button className="focus-ring ml-auto rounded px-2 py-1 text-foreground underline underline-offset-4" onClick={exitGuest}>Exit guest / Sign in</button>}</div>
}
export function AiUnavailable() {
  return <div className="m-auto max-w-lg p-8 text-center"><div className="mb-5"><BetaBadge /></div><h2 className="mb-3 text-2xl font-semibold tracking-tight">AI is still ahead of us.</h2><p className="leading-relaxed text-muted-foreground">{AI_BETA_MESSAGE}</p><p className="mt-4 text-small text-muted-foreground">You can explore the workspace, write notes, and organize tasks and projects. AI transcription, summaries, and chat will arrive in a future release.</p></div>
}
