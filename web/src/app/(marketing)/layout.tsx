import '@/views/public/public.css'

/**
 * Marketing/public layout. These routes are always dark. `data-theme="dark"` pins the app's dark
 * token palette (for shared components like the mobile sheet); `data-public` switches on the public
 * world (pixel-light ground, ink/paper tokens) from views/public/public.css. Server Component.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="dark" data-public className="min-h-dvh">
      {children}
    </div>
  )
}
