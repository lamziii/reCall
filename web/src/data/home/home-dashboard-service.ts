import { getWorkspaceData } from '../workspace-repository'
import type { Person } from '../types'
import type { HomeDashboardData, SessionSummary, UpcomingSession } from './types'
import { formatDateLabel, formatDuration, formatTimeLabel, greetingForHour } from './format'
import { isToday, isPast } from '../sample/date-helpers'

/** How many rows Home lists. "View all" on Sessions has the rest. */
export const HOME_RECENT_LIMIT = 8
export const HOME_UPCOMING_LIMIT = 3
/** A meeting that started up to this long ago still counts as "coming up" (you may be running late). */
export const UPCOMING_GRACE_MS = 30 * 60 * 1000

const sessionHref = (id: string) => `/app/sessions/${id}`

function names(people: Person[], ids: string[]): string[] {
  return ids.map((id) => people.find((p) => p.id === id)?.name).filter((n): n is string => Boolean(n))
}

/** Demo mode (localStorage sample workspace). Returns null when there is no workspace data yet. */
export function getHomeDashboardData(now = new Date()): HomeDashboardData | null {
  const data = getWorkspaceData()
  if (!data) return null
  const { sessions, people, projects, tasks, decisions } = data
  const time = (iso: string) => new Date(iso).getTime()

  const upcoming: UpcomingSession[] = sessions
    .filter((s) => s.status === 'scheduled' && time(s.date) > now.getTime() - UPCOMING_GRACE_MS)
    .sort((a, b) => time(a.date) - time(b.date))
    .slice(0, HOME_UPCOMING_LIMIT)
    .map((s) => ({
      id: s.id,
      title: s.title,
      dayLabel: formatDateLabel(s.date),
      timeLabel: formatTimeLabel(s.date),
      participantNames: names(people, s.participantIds),
      href: sessionHref(s.id),
    }))

  const recentSessions: SessionSummary[] = sessions
    .filter((s) => s.status !== 'scheduled')
    .sort((a, b) => time(b.date) - time(a.date))
    .slice(0, HOME_RECENT_LIMIT)
    .map((s) => ({
      id: s.id,
      title: s.title,
      dayLabel: formatDateLabel(s.date),
      timeLabel: formatTimeLabel(s.date),
      durationLabel: s.durationMinutes ? formatDuration(s.durationMinutes) : '',
      projectName: projects.find((p) => p.id === s.projectId)?.name,
      participantNames: names(people, s.participantIds),
      status: s.status,
      href: sessionHref(s.id),
    }))

  return {
    upcoming,
    recentSessions,
    followUps: {
      decisionsToReview: decisions.filter((d) => d.status === 'pending-review').length,
      tasksDue: tasks.filter((t) => t.status !== 'done' && t.dueDate && (isPast(t.dueDate) || isToday(t.dueDate))).length,
    },
  }
}

export { greetingForHour }
