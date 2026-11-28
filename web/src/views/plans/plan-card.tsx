import { Check, Minus } from 'lucide-react'
import { APP_BASE } from '@/app/shell/nav-config'
import { useAuth } from '@/lib/auth/auth-context'
import { cn } from '@/lib/utils'
import { Chip, PublicButton } from '@/views/public/ui'
import type { MarketingPlan } from './plan-data'

export function PlanCard({ plan }: { plan: MarketingPlan }) {
  const { user } = useAuth()
  const isMailto = plan.cta.href.startsWith('mailto:')
  // Already signed in? The onboarding funnel would just loop them back out, so send them to the app.
  const ctaHref = user && !isMailto ? APP_BASE : plan.cta.href
  const ctaLabel = user && !isMailto ? 'Go to dashboard' : plan.cta.label
  const variant = plan.highlighted ? 'primary' : 'secondary'

  return (
    <div
      className={cn(
        'flex h-full flex-col gap-7 p-6 sm:p-7',
        plan.highlighted
          ? 'l-card-raised shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--l-blue)_45%,transparent),var(--l-shadow-float)]'
          : 'l-card',
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--l-paper)]">{plan.name}</h2>
          {plan.highlighted && <Chip kind="task">Most popular</Chip>}
        </div>
        <p className="text-[15px] leading-[1.5] text-[var(--l-mute)]">{plan.tagline}</p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-baseline gap-1.5">
          <span className="l-num text-[clamp(2.75rem,2.2rem+1.2vw,3.5rem)] font-semibold leading-none tracking-[-0.04em] text-[var(--l-paper)]">
            {plan.price}
          </span>
          {plan.priceSuffix && <span className="text-[15px] text-[var(--l-mute)]">{plan.priceSuffix}</span>}
        </div>
        {plan.priceNote && <p className="text-[14px] leading-[1.5] text-[var(--l-soft)]">{plan.priceNote}</p>}
        {plan.trialDays && <p className="text-[14px] font-medium text-[var(--l-blue)]">{plan.trialDays}-day free trial, no card required</p>}
      </div>

      {isMailto ? (
        <PublicButton href={plan.cta.href} variant={variant} size="lg" className="w-full">
          {plan.cta.label}
        </PublicButton>
      ) : (
        <PublicButton to={ctaHref} variant={variant} size="lg" className="w-full" arrow={plan.highlighted}>
          {ctaLabel}
        </PublicButton>
      )}

      <ul className="flex flex-col gap-3.5 border-t border-[var(--l-line)] pt-6">
        {plan.features.map((feature) => (
          <li key={feature.label} className="flex items-start gap-3">
            {feature.included ? (
              <Check className="mt-0.5 size-[18px] shrink-0 text-[var(--l-blue)]" strokeWidth={2} aria-hidden />
            ) : (
              <Minus className="mt-0.5 size-[18px] shrink-0 text-[var(--l-dim)]" strokeWidth={2} aria-hidden />
            )}
            <span className={cn('text-[15px] leading-[1.5]', feature.included ? 'text-[var(--l-paper)]' : 'text-[var(--l-soft)]')}>
              {feature.label}
              {!feature.included && <span className="sr-only"> (not included)</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
