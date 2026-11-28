import { VisuallyHidden } from '@/components/primitives/visually-hidden'
import { Container } from '@/components/layout/container'
import { Reveal } from '@/views/home/reveal'
import { Navigation } from '@/views/home/navigation'
import { Footer } from '@/views/home/footer'
import { PixelPool } from '@/views/public/pixel/pixel-pool'
import { PlanCard } from './plan-card'
import { MARKETING_PLANS } from './plan-data'

export function PlansPage() {
  return (
    <div className="min-h-dvh">
      <VisuallyHidden as="a" href="#main-content" focusable>
        Skip to content
      </VisuallyHidden>

      <Navigation />

      <main id="main-content">
        <section className="relative pb-24 pt-32 sm:pb-32 sm:pt-40">
          <Container width="page">
            <div className="flex flex-col items-center text-center">
              <Reveal>
                <h1 className="max-w-[16ch] text-balance text-[clamp(2.5rem,1.3rem+4vw,4.75rem)] font-medium leading-[1] tracking-[-0.04em]">
                  Plans that scale with your team.
                </h1>
              </Reveal>
              <Reveal delay={0.08}>
                <p className="mt-6 max-w-[34rem] text-balance text-[clamp(1.0625rem,1rem+0.2vw,1.1875rem)] leading-[1.6] text-[var(--l-mute)]">
                  Start solo, then bring your team in when you're ready. Every plan includes AI summaries, decisions,
                  and tasks pulled straight out of your conversations.
                </p>
              </Reveal>
            </div>

            <Reveal delay={0.16} className="mt-16 sm:mt-20">
              <div className="relative isolate">
                {/* The light pools under the plans (starting at the cards' bottom edge, so it never
                    shows as stripes in the gutters), brightest beneath the highlighted one. */}
                <PixelPool span={1.6} strength={1} className="absolute -inset-x-24 -bottom-28 top-full -z-10 h-[7rem] w-[calc(100%+12rem)]" />
                <div className="grid items-stretch gap-4 md:grid-cols-3 md:gap-5">
                  {MARKETING_PLANS.map((plan) => (
                    <PlanCard key={plan.id} plan={plan} />
                  ))}
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.22} className="mt-32">
              <p className="text-center text-[15px] text-[var(--l-soft)]">
                Prices in USD, billed monthly. Need something different?{' '}
                <a href="mailto:sales@recall.app" className="l-underline text-[var(--l-paper)]">
                  Talk to us
                </a>
                .
              </p>
            </Reveal>
          </Container>
        </section>
      </main>

      <Footer />
    </div>
  )
}
