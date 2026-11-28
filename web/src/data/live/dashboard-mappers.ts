// Live (Firestore) aggregation for Home and the Calendar — built purely from the real `sessions` +
// `tasks` snapshots, no sample data. Produces the same HomeDashboardData / CalendarMonthData shapes
// as the demo services, so the pages render either. Pure functions, so they're unit-testable.
import type { HomeDashboardData, SessionSummary, UpcomingSession } from '@/data/home/types'
import { HOME_RECENT_LIMIT, HOME_UPCOMING_LIMIT, UPCOMING_GRACE_MS } from '@/data/home/home-dashboard-service'
import type { CalendarDay, CalendarDeadlineItem, CalendarListItem, CalendarMonthData, CalendarSessionPill } from '@/data/calendar/types'
import { formatDateLabel, formatDueLabel, formatDuration, formatTimeLabel } from '@/data/home/format'
import type { LiveSessionDoc, LiveTaskDoc } from './types'
import { liveSessionStatus, sessionDurationMinutes, tsToIso } from './mappers'

const sessionHref = (id: string) => `/app/sessions/${id}`

const createdMs = (s: LiveSessionDoc) => new Date(tsToIso(s.created_at)).getTime()
const isOpen = (t: LiveTaskDoc) => t.status !== 'done'
const dueMs = (t: LiveTaskDoc) => (t.deadline ? new Date(t.deadline).getTime() : Number.POSITIVE_INFINITY)
const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()

/** Where a session is placed on the calendar: a scheduled meeting's start time, otherwise when it
 *  was recorded. */
const sessionDisplayIso = (s: LiveSessionDoc) => tsToIso(s.scheduled_at ?? s.created_at)
const isScheduled = (s: LiveSessionDoc) => s.status === 'scheduled'

function durationLabel(s: LiveSessionDoc): string {
  const mins = sessionDurationMinutes(s)
  return mins ? formatDuration(mins) : ''
}

export function toLiveHomeData(sessions: LiveSessionDoc[], tasks: LiveTaskDoc[], now = new Date()): HomeDashboardData {
  const nowMs = now.getTime()
  const endOfToday = new Date(now)
  endOfToday.setHours(23, 59, 59, 999)

  // Meetings scheduled ahead (from the Calendar), soonest first.
  const upcoming: UpcomingSession[] = sessions
    .filter((s) => isScheduled(s) && new Date(sessionDisplayIso(s)).getTime() > nowMs - UPCOMING_GRACE_MS)
    .sort((a, b) => new Date(sessionDisplayIso(a)).getTime() - new Date(sessionDisplayIso(b)).getTime())
    .slice(0, HOME_UPCOMING_LIMIT)
    .map((s) => {
      const iso = sessionDisplayIso(s)
      return {
        id: s.id,
        title: s.title?.trim() || 'Untitled meeting',
        dayLabel: formatDateLabel(iso),
        timeLabel: formatTimeLabel(iso),
        participantNames: s.participants ?? [],
        href: sessionHref(s.id),
      }
    })

  // Recorded or imported sessions, newest first.
  const recentSessions: SessionSummary[] = sessions
    .filter((s) => !isScheduled(s))
    .sort((a, b) => createdMs(b) - createdMs(a))
    .slice(0, HOME_RECENT_LIMIT)
    .map((s) => {
      const iso = tsToIso(s.created_at)
      return {
        id: s.id,
        title: s.title?.trim() || 'Untitled session',
        dayLabel: formatDateLabel(iso),
        timeLabel: formatTimeLabel(iso),
        durationLabel: durationLabel(s),
        projectName: s.project_name ?? undefined,
        participantNames: s.participants ?? [],
        status: liveSessionStatus(s),
        href: sessionHref(s.id),
      }
    })

  return {
    upcoming,
    recentSessions,
    followUps: {
      // Live decisions live inside each Session Review; there is no approval queue to count yet.
      decisionsToReview: 0,
      tasksDue: tasks.filter((t) => isOpen(t) && t.deadline && new Date(t.deadline).getTime() <= endOfToday.getTime()).length,
    },
  }
}

// ---- Calendar ----------------------------------------------------------------

function sessionPill(s: LiveSessionDoc): CalendarSessionPill {
  return { id: s.id, title: s.title?.trim() || 'Untitled session', timeLabel: formatTimeLabel(sessionDisplayIso(s)), status: liveSessionStatus(s) }
}
function deadlinePill(t: LiveTaskDoc): CalendarSessionPill {
  return { id: `task-${t.id}`, title: t.title, timeLabel: 'Due', status: 'scheduled' }
}

/** Builds the month grid + side lists from real sessions and dated tasks. */
export function toLiveCalendarData(sessions: LiveSessionDoc[], tasks: LiveTaskDoc[], year: number, month: number): CalendarMonthData {
  const first = new Date(year, month, 1)
  const gridStart = new Date(year, month, 1 - first.getDay()) // back up to the Sunday of the first row
  const today = new Date()

  const days: CalendarDay[] = Array.from({ length: 42 }, (_, i) => {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)
    const sessionPills = sessions.filter((s) => isSameDay(new Date(sessionDisplayIso(s)), date)).map(sessionPill)
    const deadlinePills = tasks.filter((t) => t.deadline && isSameDay(new Date(t.deadline), date) && isOpen(t)).map(deadlinePill)
    return {
      dateIso: date.toISOString(),
      dayNumber: date.getDate(),
      isCurrentMonth: date.getMonth() === month,
      isToday: isSameDay(date, today),
      sessions: [...sessionPills, ...deadlinePills],
    }
  })

  const listItem = (s: LiveSessionDoc): CalendarListItem => ({
    id: s.id,
    title: s.title?.trim() || 'Untitled session',
    dateLabel: formatDateLabel(sessionDisplayIso(s)),
    timeLabel: formatTimeLabel(sessionDisplayIso(s)),
    projectName: s.project_name ?? undefined,
  })

  const todaysAgenda: CalendarListItem[] = sessions
    .filter((s) => isSameDay(new Date(sessionDisplayIso(s)), today))
    .map(listItem)
    .concat(
      tasks
        .filter((t) => t.deadline && isSameDay(new Date(t.deadline), today) && isOpen(t))
        .map((t) => ({ id: `task-${t.id}`, title: t.title, dateLabel: 'Today', timeLabel: 'Due', projectName: undefined })),
    )

  const upcomingMeetings: CalendarListItem[] = sessions
    .filter((s) => isScheduled(s) && new Date(sessionDisplayIso(s)).getTime() > Date.now())
    .sort((a, b) => new Date(sessionDisplayIso(a)).getTime() - new Date(sessionDisplayIso(b)).getTime())
    .slice(0, 6)
    .map(listItem)

  const upcomingDeadlines: CalendarDeadlineItem[] = [...tasks]
    .filter((t) => t.deadline && isOpen(t))
    .sort((a, b) => dueMs(a) - dueMs(b))
    .slice(0, 8)
    .map((t) => ({
      id: `task-${t.id}`,
      title: t.title,
      dueDateLabel: formatDueLabel(t.deadline ?? undefined) ?? '',
      isOverdue: !!t.deadline && new Date(t.deadline).getTime() < Date.now(),
    }))

  const recentSessions: CalendarListItem[] = [...sessions]
    .filter((s) => !isScheduled(s))
    .sort((a, b) => createdMs(b) - createdMs(a))
    .slice(0, 6)
    .map(listItem)

  return {
    monthLabel: first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
    days,
    upcomingMeetings,
    todaysAgenda,
    upcomingDeadlines,
    recentSessions,
  }
}
