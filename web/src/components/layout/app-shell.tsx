import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface AppShellProps {
  sidebar: ReactNode
  header?: ReactNode
  children: ReactNode
  className?: string
}

/** Root workspace grid: sidebar spans full height, header sits above scrollable content. */
export function AppShell({ sidebar, header, children, className }: AppShellProps) {
  return (
    <div className={cn('grid h-dvh bg-bg grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)]', className)}>
      <div data-tour="sidebar" className="row-span-2">{sidebar}</div>
      {header}
      <div data-tour="content" className="flex min-h-0 min-w-0 flex-col overflow-hidden">{children}</div>
    </div>
  )
}
