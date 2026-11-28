import '@/views/public/public.css'

/**
 * Sign-up layout. Always dark, and shares the public world with /login and the marketing pages (see
 * (auth)/layout.tsx and views/public/public.css).
 */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="dark" data-public className="min-h-dvh">
      {children}
    </div>
  )
}
