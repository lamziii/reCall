/**
 * Maps live Firestore `teams`/`people`/session/project docs into the Teams view-models the existing
 * (demo-built) Teams UI already renders — same reuse pattern as data/projects/live-projects-map.ts.
 * See data/people/live-people-map.ts for the name-matching caveat on session/task linkage.
 */
import type { LivePersonDoc, LiveProjectDoc, LiveSessionDoc, LiveTeamDoc } from '@/data/live/types'
import { sessionListItem, tsToIso } from '@/data/live/mappers'
import { mapLiveStatus } from '@/data/projects/live-projects-map'
import { formatFullDateTime } from '@/data/home/format'
import type { TeamDetailData, TeamListItem } from './types'

function teamPeople(memberIds: string[], people: LivePersonDoc[]): LivePersonDoc[] {
  return memberIds.map((id) => people.find((p) => p.id === id)).filter((p): p is LivePersonDoc => Boolean(p))
}

function teamSessions(members: LivePersonDoc[], sessions: LiveSessionDoc[]): LiveSessionDoc[] {
  const names = new Set(members.map((m) => m.display_name.trim().toLowerCase()))
  return sessions.filter((s) => (s.participants ?? []).some((n) => names.has(n.trim().toLowerCase())))
}

function teamProjects(members: LivePersonDoc[], projects: LiveProjectDoc[]): LiveProjectDoc[] {
  const userIds = new Set(members.map((m) => m.user_id).filter((id): id is string => Boolean(id)))
  return projects.filter((p) => userIds.has(p.owner_id))
}

export function liveTeamToListItem(
  team: LiveTeamDoc,
  memberIds: string[],
  people: LivePersonDoc[],
  projects: LiveProjectDoc[],
  sessions: LiveSessionDoc[],
): TeamListItem {
  const members = teamPeople(memberIds, people)
  const sess = teamSessions(members, sessions)
  const latest = [...sess].sort((a, b) => new Date(tsToIso(b.created_at) || 0).getTime() - new Date(tsToIso(a.created_at) || 0).getTime())[0]
  return {
    id: team.id,
    name: team.name,
    description: team.description || '',
    memberCount: members.length,
    memberNames: members.map((m) => m.display_name),
    projectsCount: teamProjects(members, projects).length,
    sessionsCount: sess.length,
    lastActivityLabel: latest ? formatFullDateTime(tsToIso(latest.created_at) || new Date().toISOString()) : undefined,
  }
}

export function liveTeamToDetail(
  team: LiveTeamDoc,
  memberIds: string[],
  people: LivePersonDoc[],
  projects: LiveProjectDoc[],
  sessions: LiveSessionDoc[],
): TeamDetailData {
  const members = teamPeople(memberIds, people)
  return {
    id: team.id,
    name: team.name,
    description: team.description || '',
    members: members.map((m) => ({ id: m.id, name: m.display_name, role: m.title || 'Member' })),
    projects: teamProjects(members, projects).map((p) => ({ id: p.id, name: p.name, status: mapLiveStatus(p.status) })),
    sessions: teamSessions(members, sessions).map(sessionListItem),
    // No live `decisions` collection exists yet (decisions are demo-only) — honest empty, not faked.
    recentDecisions: [],
  }
}
