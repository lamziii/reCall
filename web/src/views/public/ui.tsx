import { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from '@/lib/router-compat'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'quiet'
type Size = 'md' | 'lg'

interface CommonProps {
  variant?: Variant
  size?: Size
  /** Adds the trailing arrow that nudges right on hover. */
  arrow?: boolean
  className?: string
  children: ReactNode
}

/**
 * The public pages' button: 10px corners, a paper-white primary, a ringed secondary. Renders a
 * client-side link (`to`), a plain anchor (`href`, e.g. mailto:) or a button.
 */
export function PublicButton({
  variant = 'primary',
  size = 'md',
  arrow,
  className,
  children,
  to,
  href,
  ...rest
}: CommonProps & ({ to: string; href?: never } | { href: string; to?: never }) & { onClick?: () => void; 'aria-label'?: string }) {
  const content = (
    <>
      {children}
      {arrow && <ArrowRight aria-hidden className="l-btn-arrow" strokeWidth={2} />}
    </>
  )
  const props = { className: cn('l-btn', className), 'data-variant': variant, 'data-size': size, ...rest }
  if (to) {
    return (
      <Link to={to} {...props}>
        {content}
      </Link>
    )
  }
  return (
    <a href={href} {...props}>
      {content}
    </a>
  )
}

/** Same look as PublicButton, as a real <button> (forms, async actions). */
export const PublicActionButton = forwardRef<
  HTMLButtonElement,
  CommonProps & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { loading?: boolean; leftIcon?: ReactNode }
>(function PublicActionButton({ variant = 'primary', size = 'md', arrow, loading, leftIcon, className, children, disabled, type = 'button', ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      data-variant={variant}
      data-size={size}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn('l-btn', className)}
      {...rest}
    >
      {loading ? <Squares /> : leftIcon}
      {children}
      {arrow && !loading && <ArrowRight aria-hidden className="l-btn-arrow" strokeWidth={2} />}
    </button>
  )
})

/** Loading mark in the world's own vocabulary: three squares lighting in turn. */
export function Squares() {
  return (
    <span aria-hidden className="inline-flex items-center gap-[3px]">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-[5px] rounded-[1.5px] bg-current motion-safe:animate-pulse"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  )
}

/** A semantic chip: decision (emerald), task (blue), risk (rose), question (amber), neutral. */
export function Chip({ kind, children, className }: { kind: 'decision' | 'task' | 'risk' | 'question' | 'neutral'; children: ReactNode; className?: string }) {
  return (
    <span data-kind={kind} className={cn('l-chip', className)}>
      {children}
    </span>
  )
}
