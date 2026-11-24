import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { Container } from '@/components/layout/container'
import { PublicButton } from '@/views/public/ui'
import { ENTRANCE, dissolveMask, dissolveTop, playEntrance, shimmer } from '@/views/public/pixel/hero-veil'
import { HORIZON_SRC } from '@/views/public/pixel/pixel-pool'
import { prefersReducedMotion } from '@/views/public/pixel/grid'
import heroImage from '@/assets/marketing/recall-session-review.webp'

const HORIZON = 'h-full w-full object-cover object-[50%_62%]'
const d = (s: string) => ({ '--d': s }) as CSSProperties

/**
 * The hero sits in Recall's pixel light: the horizon frame graded to Recall blue, opening from a lit
 * row of squares on load, then breathing. The product screenshot rises out of the horizon, and below
 * its top edge the light breaks up into the page's own squares.
 */
export function Hero() {
  const root = useRef<HTMLElement>(null)

  // Size the light to the screenshot: the horizon row lands on the screenshot's top edge, and the
  // veil spills a little further down behind it, where the picture dissolves into squares.
  useLayoutEffect(() => {
    const el = root.current!
    const veil = el.querySelector<HTMLElement>('[data-veil]')!
    const shotBox = el.querySelector<HTMLElement>('[data-shot-box]')!
    const cover = el.querySelector<HTMLCanvasElement>('[data-cover]')!
    const edge = el.querySelector<HTMLCanvasElement>('[data-shimmer]')!
    const motion = !prefersReducedMotion()
    const ink = getComputedStyle(el.closest('[data-public]') ?? document.body).backgroundColor

    let stopShimmer = () => {}
    let lightH = 0
    const layout = () => {
      const top = el.getBoundingClientRect().top
      const shotTop = shotBox.getBoundingClientRect().top - top
      // On wide screens the light fans out on both sides of the screenshot. On phones the
      // screenshot spans the width, so the horizon sits a little above it, in the gap, to be seen.
      const lift = el.clientWidth < 768 ? Math.min(44, shotTop * 0.07) : 0
      lightH = Math.round((shotTop - lift) / ENTRANCE.horizon)
      const spill = Math.max(0, Math.min(window.innerHeight * 0.36, el.offsetHeight - lightH))
      el.style.setProperty('--light-h', `${lightH}px`)
      el.style.setProperty('--spill', `${Math.round(spill)}px`)
      const url = `url(${dissolveMask(veil.clientWidth, veil.clientHeight, lightH)})`
      veil.style.setProperty('mask-image', url)
      veil.style.setProperty('-webkit-mask-image', url)
      stopShimmer()
      const from = dissolveTop(lightH)
      stopShimmer = shimmer(edge, ink, { top: from, height: Math.max(1, veil.clientHeight - from), still: !motion })
    }
    layout()

    let pending = 0
    let lastW = el.clientWidth
    const ro = new ResizeObserver(() => {
      // Height changes as the screenshot decodes; width on resize. Either moves the horizon.
      window.clearTimeout(pending)
      pending = window.setTimeout(() => {
        lastW = el.clientWidth
        layout()
      }, lastW === el.clientWidth ? 60 : 140)
    })
    ro.observe(el)

    let entrance: ReturnType<typeof playEntrance> | null = null
    let alive = true
    if (motion) {
      cover.style.display = 'block'
      entrance = playEntrance(cover, ink, lightH)
      void entrance.done.then(() => {
        if (alive) cover.style.display = 'none'
      })
    }
    el.dataset.intro = 'live'

    // The light breathes only while it can be seen.
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) delete el.dataset.asleep
      else el.dataset.asleep = ''
    })
    io.observe(veil)

    return () => {
      alive = false
      ro.disconnect()
      io.disconnect()
      window.clearTimeout(pending)
      stopShimmer()
      entrance?.cancel()
      cover.style.display = 'none'
    }
  }, [])

  return (
    <section
      ref={root}
      id="top"
      data-intro="pending"
      className="relative isolate pb-20 pt-32 sm:pb-28 sm:pt-40 lg:pt-44"
      style={{ '--light-h': '100svh', '--spill': '0px' } as CSSProperties}
    >
      {/* The light. Nested layers so the drift and the breath never fight over one transform; the
          veil itself never moves, so its squares stay on the page grid. */}
      <div
        data-veil
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-[calc(var(--light-h)+var(--spill))] overflow-hidden [mask-repeat:no-repeat] [mask-size:100%_100%] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:100%_100%]"
      >
        <div className="absolute inset-x-0 top-0 h-[var(--light-h)]">
          <div className="l-drift absolute -inset-8">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative backdrop, a tiny AVIF */}
            <img src={HORIZON_SRC} alt="" fetchPriority="high" className={`${HORIZON} [filter:grayscale(1)_contrast(1.3)_brightness(0.95)]`} />
            <div className="absolute inset-0 bg-[oklch(58%_0.19_262)] mix-blend-color" />
            {/* The swell: the same frame at high contrast, tinted Recall blue and screened on top, so
                the light itself brightens and deepens every few seconds. */}
            <div className="l-glow-turn absolute inset-0">
              <div className="l-glow absolute inset-0">
                {/* eslint-disable-next-line @next/next/no-img-element -- same decorative frame */}
                <img src={HORIZON_SRC} alt="" className={`${HORIZON} [filter:grayscale(1)_contrast(2.1)_brightness(0.85)]`} />
                <div className="absolute inset-0 bg-[oklch(64%_0.21_258)] mix-blend-multiply" />
              </div>
            </div>
            {/* Below the horizon: the light's reflection, so the squares that spill under the
                screenshot carry the same light down as it fades. */}
            <div className="absolute inset-x-0 top-full h-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- same decorative frame, mirrored */}
              <img src={HORIZON_SRC} alt="" className={`${HORIZON} -scale-y-100 [filter:grayscale(1)_contrast(1.3)_brightness(0.95)]`} />
              <div className="absolute inset-0 bg-[oklch(58%_0.19_262)] mix-blend-color" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[oklch(13.5%_0.004_260/0.75)] via-[18%] to-[var(--l-ink)] to-[34%]" />
            </div>
          </div>
          {/* Keeps the sky dark behind the headline. */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_70%_at_50%_0%,oklch(13.5%_0.004_260/0.7)_0%,transparent_60%)]" />
        </div>
        <canvas data-shimmer className="pointer-events-none absolute left-0" />
        <canvas data-cover className="pointer-events-none absolute inset-0 hidden h-full w-full" />
      </div>

      <Container width="page">
        <div className="flex flex-col items-center text-center">
          <h1 className="text-[clamp(2.75rem,1.1rem+5.4vw,6rem)] font-medium leading-[0.98] tracking-[-0.04em] text-balance">
            <span className="l-in block" style={d('0.55s')}>
              Turn every conversation
            </span>
            <span className="l-in block text-[oklch(98%_0.001_260/0.56)]" style={d('0.7s')}>
              into knowledge.
            </span>
          </h1>

          <p
            className="l-in mt-7 max-w-[36rem] text-[clamp(1.0625rem,1rem+0.25vw,1.1875rem)] leading-[1.6] text-[oklch(98%_0.001_260/0.8)] text-balance"
            style={d('0.9s')}
          >
            Recall records your meetings, understands what happened, and turns them into decisions, tasks, and
            knowledge your team can search forever.
          </p>

          <div className="l-in mt-9 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row" style={d('1.05s')}>
            <PublicButton to="/onboarding" size="lg" arrow>
              Start for free
            </PublicButton>
            <PublicButton to="/plans" size="lg" variant="secondary">
              See pricing
            </PublicButton>
          </div>
        </div>

        {/* The product, rising out of the horizon. */}
        <div data-shot-box className="mt-16 sm:mt-20">
          <div className="l-in" style={d('1.45s')}>
            <div
              className="l-card-raised rounded-[22px] p-1.5 sm:p-2"
              style={{
                maskImage: 'linear-gradient(to bottom, black 58%, transparent 98%)',
                WebkitMaskImage: 'linear-gradient(to bottom, black 58%, transparent 98%)',
              }}
            >
              <img
                src={heroImage.src}
                alt="Recall session review interface showing meeting summary, decisions, tasks, open questions, timeline, participants, and assistant panel."
                width={1586}
                height={992}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="block h-auto w-full rounded-[16px]"
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
