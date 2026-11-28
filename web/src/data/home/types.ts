import type { SessionStatusValue } from '@/components/recall/session-status'

/** A meeting scheduled ahead, for Home's "Coming up". */
export interface UpcomingSession {
  id: string
  title: string
  /** "Today", "Tomorrow" or a date. Consecutive rows with the same label are grouped. */
  dayLabel: string
  timeLabel: string
  participantNames: string[]
  href: string
}

/** A recorded or imported session, for Home's "Recent" list. */
export interface SessionSummary {
  id: string
  title: string
  /** "Today", "Yesterday" or a date. Consecutive rows with the same label are grouped. */
  dayLabel: string
  timeLabel: string
  /** Empty when the length isn't known yet (still processing, or imported text). */
  durationLabel: string
  projectName?: string
  participantNames: string[]
  status: SessionStatusValue
  href: string
}

/** What Home points you to after a meeting. Zero hides the item. */
export interface HomeFollowUps {
  /** Decisions waiting for someone to approve them. */
  decisionsToReview: number
  /** Open tasks that are overdue or due today. */
  tasksDue: number
}

export interface HomeDashboardData {
  upcoming: UpcomingSession[]
  recentSessions: SessionSummary[]
  followUps: HomeFollowUps
}
