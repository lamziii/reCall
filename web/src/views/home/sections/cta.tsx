import { Link } from '@/lib/router-compat'
import { Container } from '@/components/layout/container'
import { PublicButton } from '@/views/public/ui'
import { Reveal } from '../reveal'
import dashboardImage from '@/assets/marketing/recall-session-review.webp'

/** The close: one last line and the product, fading into the panel; the footer's light ends the page. */
export function CtaSection() {
  return (
    <section className="relative scroll-mt-24 py-20 sm:py-28 lg:py-32">
      <Container width="page">
        <div className="l-card relative isolate overflow-hidden px-6 pt-20 text-center sm:px-12 sm:pt-28">
          <Reveal>
            <h2 className="mx-auto max-w-[16ch] text-balance text-[clamp(2.25rem,1.3rem+3.2vw,4rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-[var(--l-paper)]">
              A memory that never forgets.
            </h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p className="mx-auto mt-5 max-w-[36ch] text-[clamp(1.0625rem,1rem+0.2vw,1.1875rem)] leading-[1.6] text-[var(--l-mute)]">
              Start free. Your first meeting is searchable in minutes.
            </p>
          </Reveal>
          <Reveal delay={0.14}>
            <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <PublicButton to="/onboarding" size="lg" arrow>
                Start free
              </PublicButton>
              <PublicButton to="/plans" size="lg" variant="secondary">
                See pricing
              </PublicButton>
            </div>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 text-[14px] text-[var(--l-soft)]">
              No credit card required ·{' '}
              <Link to="/login" className="l-underline text-[var(--l-mute)] hover:text-[var(--l-paper)]">
                Sign in
              </Link>
            </p>
          </Reveal>

          {/* A slice of the product, sitting in the light and fading into the panel's floor */}
          <Reveal delay={0.26} className="mt-14 sm:mt-16">
            <div className="relative mx-auto max-w-3xl">
              <div
                className="l-card-raised rounded-b-none rounded-t-[18px] p-1.5 pb-0"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 50%, transparent)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 50%, transparent)',
                }}
              >
                <img
                  src={dashboardImage.src}
                  alt=""
                  aria-hidden
                  width={1586}
                  height={992}
                  loading="lazy"
                  decoding="async"
                  className="block w-full rounded-t-[13px]"
                />
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
