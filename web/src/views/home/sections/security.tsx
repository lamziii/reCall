import { Lock, EyeOff, KeyRound, Globe, ShieldCheck, Database } from 'lucide-react'
import { SectionShell } from '../section-shell'
import { Stagger, RevealItem } from '../reveal'

const POINTS = [
  { icon: Lock, title: 'Encrypted end to end', body: 'AES-256 in transit and at rest.' },
  { icon: EyeOff, title: 'Never trained on', body: 'Your conversations train no model.' },
  { icon: KeyRound, title: 'Workspace isolation', body: 'Per-meeting roles. SSO & SCIM.' },
  { icon: Globe, title: 'Regional storage', body: 'Keep data resident in the US or EU.' },
  { icon: ShieldCheck, title: 'SOC 2 & GDPR', body: 'DPA and pen tests on request.' },
  { icon: Database, title: 'You own it', body: 'Export or delete everything, anytime.' },
]

/** A spec sheet rather than a wall of cards: two columns of hairline rows. */
export function SecuritySection() {
  return (
    <SectionShell id="security" title="Your memory, kept private." description="Security you can hand to your CISO.">
      <Stagger className="grid gap-x-16 border-t border-[var(--l-line)] md:grid-cols-2" amount={0.2}>
        {POINTS.map((p) => (
          <RevealItem key={p.title}>
            <div className="flex items-start gap-4 border-b border-[var(--l-line)] py-6">
              <span className="flex size-10 flex-none items-center justify-center rounded-[var(--l-r-btn)] bg-[var(--l-ink-3)] text-[var(--l-paper)] shadow-[inset_0_0_0_1px_var(--l-line-2)]">
                <p.icon className="size-[18px]" strokeWidth={1.6} aria-hidden />
              </span>
              <div className="flex min-w-0 flex-col gap-1 pt-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--l-paper)]">{p.title}</h3>
                <p className="text-[15.5px] text-[var(--l-mute)] sm:text-right">{p.body}</p>
              </div>
            </div>
          </RevealItem>
        ))}
      </Stagger>
    </SectionShell>
  )
}
