/** Only application routes (plus the /join invite-acceptance page) may be resumed after auth. */
export function authReturnTo(search: string): string {
  const next = new URLSearchParams(search).get('next')
  if (!next || !/^\/(app|join)(?:\/|[?#]|$)/.test(next) || /[\\\s]/.test(next)) return '/app'
  const url = new URL(next, 'https://recall.invalid')
  const allowed = (p: string) => p === '/app' || p.startsWith('/app/') || p === '/join' || p.startsWith('/join/')
  if (url.origin !== 'https://recall.invalid' || !allowed(url.pathname)) return '/app'
  return `${url.pathname}${url.search}${url.hash}`
}

export function authRoute(path: '/login' | '/onboarding', destination: string): string {
  return `${path}?${new URLSearchParams({ next: destination })}`
}
