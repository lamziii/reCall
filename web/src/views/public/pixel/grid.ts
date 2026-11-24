/**
 * Geometry of the public pages' square field, shared by the CSS ground (public.css) and every canvas
 * that draws light onto it, so a lit square always lands exactly on a resting one.
 *
 * Columns: one square is centred on the page (matching `background-position: 50% 0`).
 * Rows: anchored to the top of the document, `row * cell + (cell - size) / 2`.
 */
export const GRID = {
  cell: 28, // pitch, px
  size: 20, // square size, px
  radius: 4, // square corner radius, px
  base: 0.016, // resting square alpha
} as const

/** Columns and the x of the first square for a page `w` wide. */
export function gridColumns(w: number) {
  const centre = w / 2 - GRID.size / 2
  const ox = centre - Math.ceil(centre / GRID.cell) * GRID.cell
  const cols = Math.ceil((w - ox) / GRID.cell) + 1
  return { cols, ox }
}

/** Width the grid is laid out against (excludes the scrollbar, like the page itself). */
export const pageWidth = () => document.documentElement.clientWidth

/** Stable per-square noise in [0, 1), so a resize doesn't reshuffle the pattern. */
export function noise(r: number, c: number) {
  const s = Math.sin(r * 127.1 + c * 311.7) * 43758.5453
  return s - Math.floor(s)
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
