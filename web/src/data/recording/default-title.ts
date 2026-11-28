/** "Meeting · Tue 10:30": the title a session gets when you just hit Start, so nothing is "Untitled". */
export function defaultSessionTitle(sessionType: string, now = new Date()): string {
  const day = now.toLocaleDateString(undefined, { weekday: 'short' })
  const time = now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return `${sessionType === 'Other' ? 'Session' : sessionType} · ${day} ${time}`
}
