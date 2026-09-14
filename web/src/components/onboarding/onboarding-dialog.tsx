import { useEffect, useId, useRef, useState } from 'react'
import { useTutorial } from '@/lib/onboarding/use-tutorial'
import { ONBOARDING_STEPS } from '@/lib/onboarding/tutorial-config'
import { Button } from '@/components/ui/button'
import { BetaBadge } from '@/components/beta/beta-notice'

type Rect = { top: number; left: number; width: number; height: number }
/** Native modal traps focus; four blurred panels leave the real target visible. */
export function OnboardingDialog() {
  const { isOpen, currentStep, totalSteps, next, previous, skip } = useTutorial()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const [rect, setRect] = useState<Rect | null>(null)
  const [viewport, setViewport] = useState({ width: 1280, height: 800 })
  const step = ONBOARDING_STEPS[currentStep]
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !isOpen) return
    const previousFocus = document.activeElement as HTMLElement | null
    dialog.showModal()
    return () => { dialog.close(); previousFocus?.focus() }
  }, [isOpen])
  useEffect(() => {
    if (!isOpen || !step) return
    const target = document.querySelector(`[data-tour="${step.id}"]`)
    function measure() {
      const width = window.innerWidth, height = window.innerHeight
      setViewport({ width, height })
      const r = target?.getBoundingClientRect()
      setRect(r && r.width > 0 ? { top: Math.max(8, r.top - 5), left: Math.max(8, r.left - 5), width: Math.min(r.width + 10, width - Math.max(8, r.left - 5) - 8), height: Math.min(r.height + 10, height - Math.max(8, r.top - 5) - 8) } : null)
    }
    measure()
    const observer = new ResizeObserver(measure)
    if (target) observer.observe(target)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true) }
  }, [isOpen, step])
  if (!isOpen || !step) return null
  const hole = rect ?? { top: 0, left: 0, width: 0, height: 0 }
  const cardWidth = 360
  const left = step.id === 'sidebar' && rect ? Math.min(rect.left + rect.width + 24, viewport.width - cardWidth - 24) : Math.max(24, Math.min(rect?.left ?? (viewport.width - cardWidth) / 2, viewport.width - cardWidth - 24))
  const top = step.id === 'sidebar' || step.id === 'content' ? Math.max(24, (viewport.height - 340) / 2) : Math.min((rect?.top ?? 48) + (rect?.height ?? 0) + 24, viewport.height - 360)
  const panels = [
    { top: 0, left: 0, width: '100%', height: hole.top },
    { top: hole.top, left: 0, width: hole.left, height: hole.height },
    { top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height },
    { top: hole.top + hole.height, left: 0, width: '100%', bottom: 0 },
  ]
  return <dialog ref={ref} aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={e => { e.preventDefault(); skip() }} onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); next() } if (e.key === 'ArrowLeft') { e.preventDefault(); previous() } }} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0 text-foreground backdrop:bg-transparent">
    {panels.map((style, i) => <div key={i} aria-hidden className="absolute bg-black/55 backdrop-blur-[5px]" style={style} />)}
    {rect && <div aria-hidden className="pointer-events-none absolute rounded-xl border-2 border-white/70" style={rect} />}
    <section className="absolute flex max-h-[calc(100dvh-48px)] flex-col overflow-y-auto rounded-2xl border border-border bg-surface-raised p-6 shadow-2xl" style={{ left, top, width: cardWidth }}>
      <div className="mb-5 flex items-center justify-between"><BetaBadge /><span className="text-caption text-muted-foreground">{currentStep + 1} / {totalSteps}</span></div>
      <h2 id={titleId} className="text-2xl font-semibold leading-tight tracking-tight">{step.title}</h2>
      <p id={descriptionId} className="mt-3 text-small leading-relaxed text-muted-foreground">{step.description}</p>
      {step.helper && <p className="mt-3 text-caption leading-relaxed text-muted-foreground">{step.helper}</p>}
      <div className="mt-6 flex items-center gap-2"><Button variant="text" size="sm" onClick={skip}>Skip tour</Button><div className="ml-auto flex gap-2">{currentStep > 0 && <Button variant="secondary" size="sm" onClick={previous}>Back</Button>}<Button autoFocus size="sm" onClick={next}>{currentStep === totalSteps - 1 ? 'Start exploring' : 'Next'}</Button></div></div>
    </section>
  </dialog>
}
