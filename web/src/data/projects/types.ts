import type { ProjectStatus } from '../types'
import type { SessionDecisionItem, SessionListItem, SessionQuestionItem, SessionTaskItem } from '../sessions/types'

export type ProjectSortOption = 'updated' | 'name' | 'progress' | 'target-date'
export type ProjectStatusFilter = 'all' | ProjectStatus
export type ProjectView = 'grid' | 'list'

export interface ProjectListItem {
  id: string
  name: string
  description: string
  status: ProjectStatus
  ownerId: string
  ownerName: string
  teamNames: string[]
  progressPct: number
  targetDateLabel: string
  targetDateRaw: string
  updatedLabel: string
  updatedRaw: string
  sessionsCount: number
  decisionsCount: number
  tasksCount: number
  documentsCount: number
  nextMeetingLabel?: string
}

export interface ProjectsListData {
  projects: ProjectListItem[]
  ownerOptions: { id: string; name: string }[]
}

export interface ProjectTimelineItem {
  id: string
  label: string
  detail: string
  timestampLabel: string
  timestampRaw: string
  kind: 'session' | 'decision' | 'task'
}

export interface ProjectMember {
  name: string
  role: string
  isOwner: boolean
}

/** An explicitly-added Team reference (see data/live/types.ts LiveProjectMemberDoc) — the project
 *  keeps following this team dynamically, so no member list is copied in here. */
export interface ProjectTeamSummary {
  id: string
  name: string
}

/** An explicitly-added Person reference. */
export interface ProjectPersonSummary {
  id: string
  name: string
  role: string
}

export interface ProjectDetailData {
  id: string
  name: string
  description: string
  status: ProjectStatus
  ownerName: string
  createdAtLabel: string
  targetDateLabel: string
  progressPct: number
  aiSummary: string
  members: ProjectMember[]
  /** Explicitly-added Teams (live mode only — empty in demo mode, which has no membership model). */
  teams: ProjectTeamSummary[]
  /** Explicitly-added individual People (live mode only). */
  people: ProjectPersonSummary[]
  sessions: SessionListItem[]
  decisions: SessionDecisionItem[]
  tasks: SessionTaskItem[]
  questions: SessionQuestionItem[]
  timeline: ProjectTimelineItem[]
  documentsCount: number
}
