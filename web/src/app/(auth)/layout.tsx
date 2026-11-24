import '@/views/public/public.css'

/**
 * Auth layout. /login is always dark and shares the public world with the marketing pages (see
 * (marketing)/layout.tsx and views/public/public.css).
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="dark" data-public className="min-h-dvh">
      {children}
    </div>
  )
}
