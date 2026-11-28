import { GRID, clamp01, gridColumns, noise, smoothstep } from './grid'

/*
 * The hero's light is made of the page's own squares (ported from the recall-waitlist hero). The
 * hero starts at the top of the document, so its rows are document rows. The veil is taller than
 * the light: it spills down behind the product screenshot, and that's where the picture breaks up.
 *
 * - dissolveMask: static alpha mask for the veil. Solid down to the dissolve; from there the gaps
 *   between squares fade out, leaving the picture only inside the grid's squares.
 * - shimmer: the squares in the dissolve fade in and out on their own slow rhythms, thinning out
 *   with depth until only the page's grid is left.
 * - playEntrance: a cover for the first ~3s. The horizon row of squares lights from the centre
 *   outward, then the picture opens square by square away from it.
 */

const { cell: CELL, size: SIZE, radius: RADIUS, base: BASE } = GRID

/**
 * Where the picture starts to break up, as a fraction of the light's own height. Just below the
 * horizon row (0.68), so the light beside the product screenshot breaks into squares in the first
 * viewport rather than behind the screenshot.
 */
export const DISSOLVE_FROM = 0.74

/** How much of the picture shows in the gaps between squares above the dissolve (0..1). */
const GAP = 0.7

/** Top of the dissolve, snapped to a grid row (one row below the line, so the first row is whole light). */
export const dissolveTop = (lightH: number) => (Math.floor((lightH * DISSOLVE_FROM) / CELL) + 1) * CELL

/** Paints the veil's mask for a `w`×`h` veil whose light is `lightH` tall; returns a data URL. */
export function dissolveMask(w: number, h: number, lightH: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cv = document.createElement('canvas')
  cv.width = Math.max(1, Math.round(w * dpr))
  cv.height = Math.max(1, Math.round(h * dpr))
  const ctx = cv.getContext('2d')!
  ctx.scale(dpr, dpr)

  const { cols, ox } = gridColumns(w)
  const y0 = dissolveTop(lightH)
  const squares = (from: number, to: number) => {
    ctx.fillStyle = '#000'
    ctx.beginPath()
    for (let r = from / CELL; r * CELL < to; r++) {
      for (let c = 0; c < cols; c++) ctx.roundRect(ox + c * CELL, r * CELL + (CELL - SIZE) / 2, SIZE, SIZE, RADIUS)
    }
    ctx.fill()
  }

  // Above the dissolve the whole light is already seen through the grid: squares whole, gaps dimmer,
  // so the page's squares read inside the glow from the first viewport.
  ctx.fillStyle = `rgba(0,0,0,${GAP})`
  ctx.fillRect(0, 0, w, y0)
  squares(0, y0)

  // Below it the gaps fade out in one continuous ramp, so the grid surfaces through the picture...
  const gapFade = ctx.createLinearGradient(0, y0, 0, y0 + Math.min(h - y0, CELL * 7))
  for (let i = 0; i <= 8; i++) gapFade.addColorStop(i / 8, `rgba(0,0,0,${(GAP * (1 - smoothstep(0, 1, i / 8))).toFixed(3)})`)
  ctx.fillStyle = gapFade
  ctx.fillRect(0, y0, w, h - y0)

  // ...and every square below stays a window onto the picture; the shimmer decides how much shows.
  squares(y0, h)
  return cv.toDataURL('image/png')
}

/**
 * The living edge. `cv` sits inside the veil over the dissolve (from `top` down) and paints ink over
 * each square in proportion to how "absent" it is right now. Squares drift in and out on their own
 * slow cycles; the deeper the row, the fewer are present and the dimmer they are.
 */
export function shimmer(cv: HTMLCanvasElement, ink: string, opts: { top: number; height: number; still: boolean }) {
  const ctx = cv.getContext('2d')!
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = cv.parentElement!.clientWidth
  const { top, height } = opts
  cv.style.top = `${top}px`
  cv.style.height = `${height}px`
  cv.style.width = `${w}px`
  cv.width = Math.max(1, Math.round(w * dpr))
  cv.height = Math.max(1, Math.round(height * dpr))
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const { cols, ox } = gridColumns(w)
  const rows = Math.ceil(height / CELL)
  // Fine steps, so a square's fade never visibly ticks.
  const LEVELS = 32
  const speed = new Float32Array(rows * cols)
  const phase = new Float32Array(rows * cols)
  const base = new Float32Array(rows * cols)
  const r0 = top / CELL
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c
      base[i] = noise(r0 + r, c)
      // Slow, so squares drift in and out rather than flicker: a cycle takes ~22 to ~63s.
      speed[i] = 0.1 + noise(c + 7, r0 + r + 3) * 0.18
      phase[i] = noise(r0 + r + 31, c + 17) * Math.PI * 2
    }
  }

  const draw = (t: number) => {
    const paths: Path2D[] = Array.from({ length: LEVELS + 1 }, () => new Path2D())
    for (let r = 0; r < rows; r++) {
      const p = clamp01((r * CELL + CELL / 2) / height)
      // The top rows stay whole (no dark holes in the bright band); squares thin out further down.
      const front = p * 1.45 - 0.55
      const fall = 1 - 0.6 * p
      const y = r * CELL + (CELL - SIZE) / 2
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c
        const wave = 0.72 * base[i]! + 0.28 * (0.5 + 0.5 * Math.sin(t * speed[i]! + phase[i]!))
        const present = smoothstep(0, 1, (wave - front) / 0.4) * fall
        const level = Math.round((1 - present) * LEVELS)
        // A touch larger than the mask's square, so no light leaks round its anti-aliased edge.
        if (level > 0) paths[level]!.roundRect(ox + c * CELL - 0.75, y - 0.75, SIZE + 1.5, SIZE + 1.5, RADIUS + 0.5)
      }
    }
    ctx.clearRect(0, 0, w, height)
    ctx.fillStyle = ink
    for (let l = 1; l <= LEVELS; l++) {
      ctx.globalAlpha = l / LEVELS
      ctx.fill(paths[l]!)
    }
    ctx.globalAlpha = 1
  }

  if (opts.still) {
    draw(3)
    return () => {}
  }

  let raf = 0
  let visible = true
  const t0 = performance.now()
  const loop = (now: number) => {
    draw((now - t0) / 1000)
    raf = requestAnimationFrame(loop)
  }
  const run = () => {
    cancelAnimationFrame(raf)
    raf = 0
    if (visible && !document.hidden) raf = requestAnimationFrame(loop)
  }
  const io = new IntersectionObserver(([e]) => {
    visible = Boolean(e?.isIntersecting)
    run()
  })
  io.observe(cv)
  document.addEventListener('visibilitychange', run)
  draw(0)
  run()
  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    document.removeEventListener('visibilitychange', run)
  }
}

const expoInOut = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2)

export const ENTRANCE = {
  /** Horizon row, as a fraction of the light's height (the brightest visible band of the picture). */
  horizon: 0.68,
  /** The horizon squares light from the centre outward over this window (s). */
  light: [0.1, 0.7],
  /** The picture opens away from the horizon over this window (s). */
  open: [0.75, 2.9],
  /** Everything is uncovered by this time (s). */
  end: 3.4,
} as const

/**
 * Plays the entrance on `cv` (a canvas covering the veil) and resolves when it is done. The first
 * frame is drawn synchronously, so the caller can reveal the picture underneath in the same frame.
 */
export function playEntrance(cv: HTMLCanvasElement, ink: string, lightH: number): { done: Promise<void>; cancel: () => void } {
  const ctx = cv.getContext('2d')!
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = cv.clientWidth
  const h = cv.clientHeight
  cv.width = Math.max(1, Math.round(w * dpr))
  cv.height = Math.max(1, Math.round(h * dpr))
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  const { cols, ox } = gridColumns(w)
  const rows = Math.ceil(h / CELL) + 1
  const rh = Math.floor((lightH * ENTRANCE.horizon) / CELL)
  // Squares open as the front passes, each a little late by its own noise (never early).
  const JITTER = 2.4
  const reach = Math.max(rh, rows - rh) + JITTER + 3
  const mid = (cols - 1) / 2

  // Open progress per square, 0 (covered) → 1 (picture), quantised so fills can be batched.
  const LEVELS = 8
  const holes: Path2D[] = Array.from({ length: LEVELS }, () => new Path2D())
  let start = 0
  let raf = 0
  let resolve!: () => void
  const done = new Promise<void>((r) => (resolve = r))

  /** Draws the cover at time `t` (s); returns true once the entrance is over. */
  const render = (t: number) => {
    for (let i = 0; i < LEVELS; i++) holes[i] = new Path2D()
    const covered = new Path2D()
    const lit: { x: number; y: number; a: number }[] = []

    const [o0, o1] = ENTRANCE.open
    const front = reach * expoInOut(clamp01((t - o0) / (o1 - o0)))
    const [l0, l1] = ENTRANCE.light

    for (let r = 0; r < rows; r++) {
      const dr = Math.abs(r - rh)
      const y = r * CELL
      for (let c = 0; c < cols; c++) {
        const n = noise(r, c)
        const o = clamp01((front - dr - n * JITTER) / 2.2)
        const x = ox + c * CELL
        const sy = y + (CELL - SIZE) / 2
        if (o >= 1) {
          holes[LEVELS - 1]!.rect(x - (CELL - SIZE) / 2, y, CELL, CELL)
        } else if (o > 0) {
          const level = Math.min(LEVELS - 2, Math.floor(o * (LEVELS - 1)))
          holes[level]!.roundRect(x, sy, SIZE, SIZE, RADIUS)
        } else {
          covered.roundRect(x, sy, SIZE, SIZE, RADIUS)
        }
        // The horizon row (and a dimmer row either side) lights from the centre outward.
        if (dr <= 1) {
          const at = l0 + (Math.abs(c - mid) / Math.max(1, mid)) * (l1 - l0) + n * 0.05
          const a = clamp01((t - at) / 0.2) * (1 - o) * (dr === 0 ? 1 : 0.32)
          if (a > 0.01) lit.push({ x, y: sy, a })
        }
      }
    }

    ctx.clearRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.fillStyle = ink
    ctx.fillRect(0, 0, w, h)

    // Cut the picture through: partial squares at their level's strength, open cells fully.
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = '#000'
    for (let i = 0; i < LEVELS; i++) {
      ctx.globalAlpha = i === LEVELS - 1 ? 1 : 0.18 + (0.82 * (i + 1)) / (LEVELS - 1)
      ctx.fill(holes[i]!)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1

    // Still covered: the page's own resting squares, so it reads as the same grid.
    ctx.fillStyle = `rgba(255,255,255,${BASE})`
    ctx.fill(covered)

    // The lit horizon.
    if (lit.length) {
      ctx.shadowColor = 'rgba(70,120,255,0.9)'
      ctx.shadowBlur = 18
      ctx.fillStyle = 'rgb(214,226,255)'
      for (const s of lit) {
        ctx.globalAlpha = s.a
        ctx.beginPath()
        ctx.roundRect(s.x, s.y, SIZE, SIZE, RADIUS)
        ctx.fill()
      }
      ctx.shadowBlur = 0
      ctx.globalAlpha = 1
    }

    return t >= ENTRANCE.end
  }

  const frame = (now: number) => {
    if (!start) start = now
    if (render((now - start) / 1000)) {
      ctx.clearRect(0, 0, w, h)
      resolve()
      return
    }
    raf = requestAnimationFrame(frame)
  }

  render(0)
  raf = requestAnimationFrame(frame)
  return {
    done,
    cancel: () => {
      cancelAnimationFrame(raf)
      ctx.clearRect(0, 0, w, h)
      resolve()
    },
  }
}
