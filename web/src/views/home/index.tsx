import Image from 'next/image'
import tasksPreview from '@/assets/marketing/tasks-preview.png'
import notesPreview from '@/assets/marketing/notes-preview.png'
import { VisuallyHidden } from '@/components/primitives/visually-hidden'
import { Container } from '@/components/layout/container'
import { NotebookText, CheckSquare, FolderKanban, ArrowRight } from '@/components/icons'
import { BetaBadge, GuestButton } from '@/components/beta/beta-notice'
import { Navigation } from './navigation'
import { Hero } from './hero'
import { FaqSection } from './sections/faq'
import { Footer } from './footer'
import { useScrollToHash } from './use-scroll-to-hash'

const features = [
  { icon: NotebookText, title: 'Give ideas a home.', body: 'A quiet place for meeting notes, thoughts, and the details you want to return to.', label: 'Notes' },
  { icon: CheckSquare, title: 'Keep the next step clear.', body: 'Create tasks, set priorities, and move work forward without losing the context.', label: 'Tasks' },
  { icon: FolderKanban, title: 'Bring the pieces together.', body: 'Organize projects and keep the work around each conversation in one place.', label: 'Projects' },
]
export function HomePage() {
  useScrollToHash()
  return <div className="min-h-dvh bg-bg">
    <VisuallyHidden as="a" href="#main-content" focusable>Skip to content</VisuallyHidden>
    <Navigation />
    <main id="main-content">
      <Hero />
      <section id="how" className="scroll-mt-24 border-t border-border py-24"><Container width="page">
        <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end"><h2 className="max-w-xl text-4xl font-semibold leading-tight tracking-tight">Less scattered.<br />More connected.</h2><p className="max-w-sm leading-relaxed text-muted-foreground">The conversation is just the beginning. Make space for the work that comes after.</p></div>
        <div className="grid gap-8 md:grid-cols-3">{features.map(({ icon: Icon, title, body, label }) => <article key={label} className="rounded-2xl border border-border bg-surface/50 p-7"><div className="mb-10 flex items-center justify-between"><Icon className="size-6 text-muted-foreground" aria-hidden /><span className="text-caption text-muted-foreground">{label}</span></div><h3 className="mb-3 text-xl font-medium tracking-tight">{title}</h3><p className="text-small leading-relaxed text-muted-foreground">{body}</p></article>)}</div>
      </Container></section>
      <section className="pb-20"><Container width="page"><div className="grid gap-6 md:grid-cols-2"><Image src={notesPreview} alt="Recall notes editor preview in an iPad mockup." sizes="(max-width: 768px) 100vw, 600px" className="h-auto w-full rounded-2xl" /><Image src={tasksPreview} alt="Recall tasks preview in an iPad mockup." sizes="(max-width: 768px) 100vw, 600px" className="h-auto w-full rounded-2xl" /></div></Container></section>
      <section id="beta" className="scroll-mt-24 border-t border-border py-24"><Container width="page"><div className="grid gap-12 md:grid-cols-2"><div><BetaBadge /><h2 className="mt-5 max-w-md text-4xl font-semibold leading-tight tracking-tight">Built in the open.<br />Better with your input.</h2><p className="mt-5 max-w-md leading-relaxed text-muted-foreground">Recall is an early desktop beta. Explore the workspace today and help shape what comes next.</p></div><div className="divide-y divide-border border-y border-border">{[
        ['Available to explore', 'Notes, tasks, projects, and the meeting workspace. Guest access gives you a sample workspace without creating an account.'],
        ['AI · Beta', 'Ask Recall about your meetings, decisions, and tasks, or let it summarize a conversation. Responses may occasionally be incomplete — we’re still refining it.'],
        ['Still being refined', 'Collaboration, invitations, billing, and advanced account security remain in beta. No payment is needed to explore.'],
      ].map(([title, body]) => <div key={title} className="py-6"><h3 className="mb-2 font-medium">{title}</h3><p className="text-small leading-relaxed text-muted-foreground">{body}</p></div>)}</div></div></Container></section>
      <section id="search" className="scroll-mt-24 border-t border-border py-20"><Container width="page"><div className="flex flex-col justify-between gap-8 md:flex-row md:items-center"><div><h2 className="text-3xl font-semibold tracking-tight">A shortcut back to your work.</h2><p className="mt-4 max-w-lg leading-relaxed text-muted-foreground">Search meetings, tasks, and projects from one place. Jump between pages without breaking your flow.</p></div><div className="flex items-center gap-3 rounded-2xl border border-border bg-surface px-8 py-7"><kbd className="rounded-lg border border-border px-4 py-3 text-xl">⌘</kbd><kbd className="rounded-lg border border-border px-4 py-3 text-xl">K</kbd><span className="ml-2 text-small text-muted-foreground">Find anything<br />Ctrl+K on Windows</span></div></div></Container></section>
      <section id="security" className="scroll-mt-24 border-t border-border py-16"><Container width="page"><div className="flex flex-col gap-4 md:flex-row md:justify-between"><h2 className="text-xl font-medium">Know where your work lives.</h2><p className="max-w-xl text-small leading-relaxed text-muted-foreground">Guest changes stay in this browser and do not transfer to an account. Signed-in work uses your account’s cloud workspace. This is an early testing release; keep a copy of important work.</p></div></Container></section>
      <FaqSection />
      <section className="border-t border-border py-24"><Container width="page"><div className="flex flex-col justify-between gap-8 rounded-2xl border border-border bg-surface p-10 md:flex-row md:items-center"><div><h2 className="text-3xl font-semibold tracking-tight">Take a look around.</h2><p className="mt-3 text-muted-foreground">No card. No setup. Just a little room to explore.</p><a className="focus-ring mt-6 inline-flex items-center gap-2 rounded text-small" href="/onboarding">Or create your workspace <ArrowRight className="size-4" /></a></div><div className="w-full md:max-w-xs"><GuestButton /></div></div></Container></section>
    </main><Footer />
  </div>
}
