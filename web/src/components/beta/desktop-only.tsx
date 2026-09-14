"use client"
import { useSyncExternalStore, type ReactNode } from 'react'
import { Monitor } from 'lucide-react'
import { Wordmark } from '@/components/branding'
const query = '(min-width: 1024px) and (pointer: fine)'
function subscribe(callback: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', callback)
  return () => media.removeEventListener('change', callback)
}
export function DesktopOnly({ children }: { children: ReactNode }) {
  const desktop = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
  if (desktop) return children
  return <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-bg px-7 text-center"><a href="/" aria-label="Recall home"><Wordmark size="lg" /></a><div className="mt-6 rounded-2xl border border-border p-5"><Monitor className="size-8" aria-hidden /></div><h1 className="max-w-sm text-3xl font-semibold tracking-tight">A little more room to think.</h1><p className="max-w-sm leading-relaxed text-muted-foreground">Recall is only available on desktop at the moment. Open this link on a computer with a window at least 1024 pixels wide to try the beta.</p><a href="/" className="focus-ring rounded-lg border border-border px-5 py-3 text-small">Back to homepage</a></main>
}
