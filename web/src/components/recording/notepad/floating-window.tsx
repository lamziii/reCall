'use client'

/**
 * A window inside Recall you can drag by its header and resize from its corner. Position and size
 * are remembered per browser (a per-viewer convenience), and the window always stays on screen.
 * Used for the meeting notepad; the Document PiP companion covers "over other apps".
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

const KEY = 'recall:notepad-rect'
const MIN_W = 320
const MIN_H = 300
const MARGIN = 12

function clamp(r: Rect): Rect {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const w = Math.min(Math.max(r.w, MIN_W), vw - MARGIN * 2)
  const h = Math.min(Math.max(r.h, MIN_H), vh - MARGIN * 2)
  return {
    w,
    h,
    x: Math.min(Math.max(r.x, MARGIN), vw - w - MARGIN),
    y: Math.min(Math.max(r.y, MARGIN), vh - h - MARGIN),
  }
}

function initialRect(): Rect {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || 'null') as Rect | null
    if (saved && [saved.x, saved.y, saved.w, saved.h].every(Number.isFinite)) return clamp(saved)
  } catch {
    /* storage unavailable or malformed */
  }
  // Default: bottom-right, clear of the recording bar.
  const w = 400
  const h = Math.min(560, window.innerHeight - 140)
  return clamp({ x: window.innerWidth - w - 24, y: window.innerHeight - h - 84, w, h })
}

function save(r: Rect) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(r))
  } catch {
    /* storage unavailable */
  }
}

export interface FloatingWindowRenderProps {
  /** Spread onto the element that drags the window (the header). */
  dragHandleProps: React.HTMLAttributes<HTMLDivElement>
}

export function FloatingWindow({ label, children }: { label: string; children: (p: FloatingWindowRenderProps) => ReactNode }) {
  const [rect, setRect] = useState<Rect>(initialRect)
  const [moving, setMoving] = useState<'drag' | 'resize' | null>(null)
  const start = useRef<{ px: number; py: number; r: Rect } | null>(null)
  const rectRef = useRef(rect)
  rectRef.current = rect

  useEffect(() => {
    const onResize = () => setRect((r) => clamp(r))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const begin = useCallback((mode: 'drag' | 'resize', e: React.PointerEvent) => {
    if (e.button !== 0) return
    start.current = { px: e.clientX, py: e.clientY, r: rectRef.current }
    setMoving(mode)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }, [])

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      const s = start.current
      if (!s || !moving) return
      const dx = e.clientX - s.px
      const dy = e.clientY - s.py
      setRect(clamp(moving === 'drag' ? { ...s.r, x: s.r.x + dx, y: s.r.y + dy } : { ...s.r, w: s.r.w + dx, h: s.r.h + dy }))
    },
    [moving],
  )

  const end = useCallback(() => {
    if (!start.current) return
    start.current = null
    setMoving(null)
    save(rectRef.current)
  }, [])

  const dragHandleProps: React.HTMLAttributes<HTMLDivElement> = {
    onPointerDown: (e) => {
      // Let inputs and buttons in the header work normally.
      if ((e.target as HTMLElement).closest('input, button, select, textarea, a')) return
      begin('drag', e)
    },
    onPointerMove: onMove,
    onPointerUp: end,
    onPointerCancel: end,
    className: cn('touch-none select-none', moving === 'drag' ? 'cursor-grabbing' : 'cursor-grab'),
  }

  return (
    <section
      role="dialog"
      aria-label={label}
      aria-modal="false"
      className={cn(
        'fixed z-50 flex flex-col overflow-hidden rounded-xl border border-border shadow-[0_24px_64px_-24px_rgba(0,0,0,0.55),0_2px_8px_-2px_rgba(0,0,0,0.25)]',
        moving && 'select-none',
      )}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
    >
      {children({ dragHandleProps })}
      <div
        aria-hidden
        onPointerDown={(e) => begin('resize', e)}
        onPointerMove={onMove}
        onPointerUp={end}
        onPointerCancel={end}
        className="absolute bottom-0 right-0 size-4 cursor-nwse-resize touch-none"
      >
        <svg viewBox="0 0 16 16" className="size-4 text-subtle-foreground/70" aria-hidden>
          <path d="M14 6v8H6M14 10v4h-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>
    </section>
  )
}
