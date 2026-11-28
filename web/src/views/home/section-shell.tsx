import type { ReactNode } from 'react'
import { Container } from '@/components/layout/container'
import { cn } from '@/lib/utils'
import { Reveal } from './reveal'

export interface SectionShellProps {
  id?: string
  title: ReactNode
  description?: ReactNode
  /** `start`: headline and its supporting line stacked on the left; `center`: both centred. */
  align?: 'start' | 'center'
  width?: 'content' | 'page' | 'wide'
  children?: ReactNode
  className?: string
  bodyClassName?: string
}

/** Section headline type, shared by sections that lay out their own header. */
export const SECTION_TITLE =
  'text-balance text-[clamp(2rem,1.25rem+2.4vw,3.25rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-[var(--l-paper)]'
export const SECTION_LEAD = 'text-[clamp(1.0625rem,1rem+0.2vw,1.1875rem)] leading-[1.6] text-[var(--l-mute)]'

/**
 * Shared marketing section. Owns the page's vertical rhythm and the header: a big, tight headline
 * with at most one supporting line directly under it, left-aligned or centred. Every section
 * renders through this, or its exported type, so spacing never drifts.
 */
export function SectionShell({ id, title, description, align = 'start', width = 'page', children, className, bodyClassName }: SectionShellProps) {
  const centered = align === 'center'
  return (
    <section id={id} className={cn('relative scroll-mt-24 py-20 sm:py-28 lg:py-32', className)}>
      <Container width={width}>
        <div className={cn('flex flex-col', centered ? 'items-center text-center' : 'items-start')}>
          <Reveal>
            <h2 className={cn(SECTION_TITLE, centered ? 'max-w-[18ch]' : 'max-w-[18ch]')}>{title}</h2>
          </Reveal>
          {description && (
            <Reveal delay={0.06}>
              <p className={cn(SECTION_LEAD, 'mt-5 max-w-[44ch]', centered && 'mx-auto')}>{description}</p>
            </Reveal>
          )}
        </div>

        {children && <div className={cn('mt-14 sm:mt-16', bodyClassName)}>{children}</div>}
      </Container>
    </section>
  )
}
