import { Navigation } from '@/views/home/navigation'
import { Footer } from '@/views/home/footer'
import { BetaNotice, GuestButton } from '@/components/beta/beta-notice'
export function PlansPage() {
  return <div className="min-h-dvh bg-bg"><Navigation /><main className="mx-auto max-w-2xl px-6 pb-24 pt-36"><h1 className="text-4xl font-semibold tracking-tight">Explore now. Plans come later.</h1><p className="mb-8 mt-5 leading-relaxed text-muted-foreground">No payment is needed for the desktop beta. Paid plans and checkout are not available yet. We’ll share pricing when the product is ready.</p><BetaNotice /><div className="mt-8 max-w-sm"><GuestButton /></div></main><Footer /></div>
}
