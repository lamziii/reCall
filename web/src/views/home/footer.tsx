import type { ReactNode } from 'react'
import { Link } from '@/lib/router-compat'
import { Wordmark } from '@/components/branding/logo'
import { Container } from '@/components/layout/container'
import { PixelPool } from '@/views/public/pixel/pixel-pool'

const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: 'Product',
    links: [
      { label: 'How it works', href: '/#how' },
      { label: 'Search', href: '/#search' },
      { label: 'Security', href: '/#security' },
      { label: 'Pricing', href: '/plans' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Contact', href: 'mailto:hello@recall.app' },
    ],
  },
  {
    heading: 'Legal',
    links: [
      { label: 'Privacy', href: '#' },
      { label: 'Terms', href: '#' },
      { label: 'Data processing', href: '#' },
    ],
  },
]

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  const className = 'l-link text-[15px]'
  return href.startsWith('/') ? (
    <Link to={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
    </a>
  )
}

/** The page's floor: quiet type, and the light rising from the bottom edge — the hero, in reverse. */
export function Footer() {
  return (
    <footer className="relative isolate border-t border-[var(--l-line)]">
      <PixelPool shape="rise" span={1.25} focus={[0.5, 0.86]} strength={0.8} className="absolute inset-x-0 bottom-0 -z-10 h-[140px] w-full sm:h-[160px]" />
      <Container width="page" className="pb-[164px] pt-16 sm:pb-[196px] lg:pt-20">
        <div className="grid gap-12 md:grid-cols-[1.5fr_repeat(3,1fr)]">
          <div className="flex flex-col gap-5">
            <Link to="/" className="w-fit rounded-md" aria-label="Recall home">
              <Wordmark size="lg" />
            </Link>
            <p className="max-w-[30ch] text-[15px] leading-[1.6] text-[var(--l-mute)]">
              The AI memory system for your organization. Every conversation, remembered.
            </p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.heading} aria-label={col.heading} className="flex flex-col items-start gap-3.5">
              <h2 className="text-[14px] font-semibold text-[var(--l-paper)]">{col.heading}</h2>
              {col.links.map((link) => (
                <FooterLink key={link.label} href={link.href}>
                  {link.label}
                </FooterLink>
              ))}
            </nav>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-3 border-t border-[var(--l-line)] pt-6 text-[13.5px] text-[var(--l-soft)] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Recall. All rights reserved.</p>
          <p>Made for teams who never want to lose a decision again.</p>
        </div>
      </Container>
    </footer>
  )
}
