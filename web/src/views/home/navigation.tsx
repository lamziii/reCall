import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from '@/lib/router-compat'
import { Menu } from 'lucide-react'
import { Wordmark } from '@/components/branding/logo'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Avatar } from '@/components/data-display/avatar'
import { APP_BASE } from '@/app/shell/nav-config'
import { useAuth } from '@/lib/auth/auth-context'
import { cn } from '@/lib/utils'
import { PublicButton } from '@/views/public/ui'

const LINKS = [
  { label: 'How it works', href: '/#how' },
  { label: 'Search', href: '/#search' },
  { label: 'Security', href: '/#security' },
  { label: 'Pricing', href: '/plans' },
]

/**
 * Client-side router Link for every destination. Section links are `/#id` (not bare `#id`) so they
 * always resolve to the homepage anchor — clicking "Security" from /plans lands on /#security, not
 * /plans#security. The homepage's scroll-to-hash effect handles the actual scroll.
 */
function NavLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link to={href} className={className}>
      {children}
    </Link>
  )
}

export function Navigation() {
  const { user } = useAuth()
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'l-tr fixed inset-x-0 top-0 z-40 border-b',
        scrolled ? 'border-[var(--l-line)] bg-[oklch(13.5%_0.004_260/0.94)]' : 'border-transparent bg-transparent',
      )}
    >
      <nav aria-label="Primary" className="mx-auto flex h-16 max-w-[var(--container-page)] items-center justify-between gap-4 px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Link to="/" className="rounded-md" aria-label="Recall home">
          <Wordmark size="lg" />
        </Link>

        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <li key={link.label}>
              <NavLink href={link.href} className="l-link block rounded-md px-3 py-2 text-[14px] font-medium">
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Link
              to={APP_BASE}
              className="l-btn h-10 gap-2.5 pl-1.5 pr-4 text-[14px]"
              data-variant="secondary"
              data-size="md"
            >
              <Avatar src={user.photoURL} name={user.name} size="sm" shape="square" />
              Dashboard
            </Link>
          ) : (
            <>
              <PublicButton to="/login" variant="quiet">
                Sign in
              </PublicButton>
              <PublicButton to="/onboarding">Start free</PublicButton>
            </>
          )}
        </div>

        <Sheet>
          <SheetTrigger>
            <button type="button" aria-label="Open menu" className="l-btn size-11 !px-0 md:hidden" data-variant="quiet" data-size="md">
              <Menu aria-hidden strokeWidth={1.75} className="!size-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="max-w-72 border-[var(--l-line)] bg-[var(--l-ink-2)]" aria-label="Mobile navigation">
            <ul className="flex flex-col gap-1">
              {LINKS.map((link) => (
                <li key={link.label}>
                  <NavLink
                    href={link.href}
                    className="block rounded-[var(--l-r-btn)] px-3 py-3 text-[16px] font-medium text-[var(--l-paper)] hover:bg-[oklch(100%_0_0/0.06)]"
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-col gap-2">
              {user ? (
                <>
                  <div className="flex items-center gap-3 rounded-md px-3 py-2">
                    <Avatar src={user.photoURL} name={user.name} size="md" />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-[var(--l-paper)]">{user.name}</p>
                      <p className="truncate text-[13px] text-[var(--l-mute)]">{user.email}</p>
                    </div>
                  </div>
                  <PublicButton to={APP_BASE} size="lg">
                    Go to dashboard
                  </PublicButton>
                </>
              ) : (
                <>
                  <PublicButton to="/login" variant="secondary" size="lg">
                    Sign in
                  </PublicButton>
                  <PublicButton to="/onboarding" size="lg">
                    Start free
                  </PublicButton>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  )
}
