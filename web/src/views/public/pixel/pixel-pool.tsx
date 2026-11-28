import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { GRID, clamp01, gridColumns, noise, pageWidth, prefersReducedMotion } from './grid'

/*
 * Recall's pixel light (ported from the recall-waitlist site). A pool of the hero's light (the same
 * horizon frame and blue grade: a white core through Recall blue to deep blue) seen only through the
 * page's own grid squares. Squares are whole near the pool's heart and scatter and dim toward its
 * edge, each drifting in and out on its own slow cycle. Every square lands on the background grid.
 *
 * shape "ellipse": a puddle, brightest at its centre.
 * shape "rise":    light rising from the pool's bottom edge, brightest bottom-centre.
 */

const { cell: CELL, size: SIZE, radius: RADIUS } = GRID
const TAU = Math.PI * 2
const LEVELS = 24
/** Recall blue, oklch(58% 0.19 262), as sRGB for canvas colour blending. */
const BLUE = 'rgb(54,114,232)'
export const HORIZON_SRC = '/landing/horizon.avif'

const smooth = (x: number) => {
  const t = clamp01(x)
  return t * t * (3 - 2 * t)
}

/** The hero's light, graded like the hero (grey, contrast, Recall blue), rendered once and shared. */
let light: Promise<HTMLCanvasElement> | null = null
function gradedLight() {
  light ??= new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.src = HORIZON_SRC
    img.onload = () => {
      const W = 1600
      const H = Math.round((W * img.naturalHeight) / img.naturalWidth)
      const cv = document.createElement('canvas')
      cv.width = W
      cv.height = H
      const ctx = cv.getContext('2d')!
      ctx.filter = 'grayscale(1) contrast(1.3) brightness(0.95)'
      ctx.drawImage(img, 0, 0, W, H)
      ctx.filter = 'none'
      // Grey it again by compositing (for browsers without canvas filters), then colour it.
      ctx.globalCompositeOperation = 'saturation'
      ctx.fillStyle = '#808080'
      ctx.fillRect(0, 0, W, H)
      ctx.globalCompositeOperation = 'color'
      ctx.fillStyle = BLUE
      ctx.fillRect(0, 0, W, H)
      resolve(cv)
    }
    img.onerror = reject
  })
  return light
}

interface Square {
  x: number
  y: number
  /** Distance from the pool's heart, 0 (centre) → 1 (edge). */
  d: number
  n: number
  sp: number
  ph: number
}

export interface PixelPoolProps {
  className?: string
  shape?: 'ellipse' | 'rise'
  /** Which point of the light sits at the pool's heart, as fractions of the frame (the horizon core is 0.5, 0.84). */
  focus?: [number, number]
  /** How many pool-widths the light frame spans: larger shows a broader, softer slice. */
  span?: number
  /** Overall strength, 0..1. */
  strength?: number
}

export function PixelPool({ className, shape = 'ellipse', focus = [0.5, 0.84], span = 1.6, strength = 1 }: PixelPoolProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [fx, fy] = focus

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    // Phones and tablets get the light as a still image: no shimmer loop, kinder to the battery.
    const still = prefersReducedMotion() || window.matchMedia('(max-width: 1023.98px)').matches
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let squares: Square[] = []
    let w = 0
    let h = 0
    let src: HTMLCanvasElement | null = null
    let pattern: CanvasPattern | null = null
    let t = 3

    const fit = () => {
      if (!src) return
      pattern = ctx.createPattern(src, 'no-repeat')
      const k = (w * span) / src.width
      const cx = w / 2
      const cy = shape === 'rise' ? h : h / 2
      pattern?.setTransform(new DOMMatrix().translate(cx - fx * src.width * k, cy - fy * src.height * k).scale(k))
    }

    // Lay the squares on the page grid: rows are document rows, columns the page's columns.
    const seat = (r: DOMRect) => {
      const docL = r.left + window.scrollX
      const docT = r.top + window.scrollY
      const { cols, ox } = gridColumns(pageWidth())
      // A puddle keeps only whole squares; rising light runs off the bottom and sides, cut by the edge.
      const bleed = shape === 'rise'
      squares = []
      for (let row = Math.floor(docT / CELL) - 1; row * CELL < docT + h; row++) {
        const y = row * CELL + (CELL - SIZE) / 2 - docT
        if (y < 0 || (bleed ? y >= h : y + SIZE > h)) continue
        for (let c = 0; c < cols; c++) {
          const x = ox + c * CELL - docL
          if (bleed ? x + SIZE <= 0 || x >= w : x < 0 || x + SIZE > w) continue
          const px = (x + SIZE / 2 - w / 2) / (w / 2)
          const py = y + SIZE / 2
          const d = shape === 'rise' ? clamp01(((h - py) / h) * 0.92 + px * px * 0.32) : Math.hypot(px, (py - h / 2) / (h / 2))
          if (d >= 1) continue
          squares.push({ x, y, d, n: noise(row, c), sp: 0.1 + noise(c + 7, row + 3) * 0.18, ph: noise(row + 31, c + 17) * TAU })
        }
      }
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      if (!pattern) return
      const paths: Path2D[] = Array.from({ length: LEVELS + 1 }, () => new Path2D())
      for (const s of squares) {
        const front = s.d * 1.45 - 0.5
        const wave = 0.72 * s.n + 0.28 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))
        const present = Math.min(1, smooth((wave - front) / 0.4) * (1 - 0.6 * s.d) * strength)
        const level = Math.round(present * LEVELS)
        if (level > 0) paths[level]!.roundRect(s.x, s.y, SIZE, SIZE, RADIUS)
      }
      ctx.fillStyle = pattern
      for (let l = 1; l <= LEVELS; l++) {
        ctx.globalAlpha = l / LEVELS
        ctx.fill(paths[l]!)
      }
      ctx.globalAlpha = 1
    }

    const layout = () => {
      const r = cv.getBoundingClientRect()
      w = r.width
      h = r.height
      cv.width = Math.max(1, Math.round(w * dpr))
      cv.height = Math.max(1, Math.round(h * dpr))
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      seat(r)
      fit()
      draw()
    }

    let raf = 0
    let visible = false
    let t0 = 0
    const loop = (now: number) => {
      if (!t0) t0 = now - t * 1000
      t = (now - t0) / 1000
      draw()
      raf = requestAnimationFrame(loop)
    }
    const run = () => {
      cancelAnimationFrame(raf)
      raf = 0
      t0 = 0
      if (!still && visible && !document.hidden) raf = requestAnimationFrame(loop)
    }

    let alive = true
    void gradedLight()
      .then((c) => {
        if (!alive) return
        src = c
        fit()
        draw()
      })
      .catch(() => {
        // Decorative: without the image the pool simply stays dark.
      })

    layout()
    // Anything above the pool can change height (fonts, images, accordions): re-seat when the page
    // or the pool itself changes size, so the squares stay on the grid.
    let pending = 0
    const relayout = () => {
      cancelAnimationFrame(pending)
      pending = requestAnimationFrame(layout)
    }
    const ro = new ResizeObserver(relayout)
    ro.observe(cv)
    ro.observe(document.body)
    const io = new IntersectionObserver(
      ([e]) => {
        visible = Boolean(e?.isIntersecting)
        run()
      },
      { threshold: 0.1 },
    )
    io.observe(cv)
    document.addEventListener('visibilitychange', run)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      cancelAnimationFrame(pending)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', run)
    }
  }, [shape, fx, fy, span, strength])

  return <canvas ref={ref} aria-hidden className={cn('pointer-events-none block', className)} />
}
