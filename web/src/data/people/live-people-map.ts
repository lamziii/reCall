/**
 * Maps live Firestore `people`/session/task/project docs into the People view-models the existing
 * (demo-built) People UI already renders — same reuse pattern as data/projects/live-projects-map.ts.
 *
 * ponytail: session/task linkage below is a best-effort case-insensitive name match against
 * `session.participants` (free-text names) and `task.owner` (free-text string) — neither is a real
 * `person_id` FK yet (see PEOPLE_TEAMS_IMPLEMENTATION_ROADMAP.md "Known limitation"). Upgrade path is
 * a participant/assignee picker that stores person_id directly; do that before trusting these counts
 * for anything more than a rough directory view.
 */
import type { LivePersonDoc, LiveProjectDoc, LiveSessionDoc, LiveTaskDoc, LiveTeamDoc } from '@/data/live/types'
import { sessionListItem, priorityDbToView, statusDbToView } from '@/data/live/mappers'
import { mapLiveStatus } from '@/data/projects/live-projects-map'
import { formatDueLabel } from '@/data/home/format'
import type { SessionTaskItem } from '../sessions/types'
import type { PeopleListData, PersonDetailData, PersonListItem } from './types'

function nameMatches(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

function personSessions(person: LivePersonDoc, sessions: LiveSessionDoc[]): LiveSessionDoc[] {
  return sessions.filter((s) => (s.participants ?? []).some((name) => nameMatches(name, person.display_name)))
}
function personTasks(person: LivePersonDoc, tasks: LiveTaskDoc[]): LiveTaskDoc[] {
  return tasks.filter((t) => t.owner && nameMatches(t.owner, person.display_name))
}
function personProjects(person: LivePersonDoc, projects: LiveProjectDoc[]): LiveProjectDoc[] {
  return person.user_id ? projects.filter((p) => p.owner_id === person.user_id) : []
}

function roleLabel(person: LivePersonDoc): string {
  return person.title || (person.status === 'active' ? 'Member' : 'External contact')
}

export function livePeopleToListData(
  people: LivePersonDoc[],
  sessions: LiveSessionDoc[],
  tasks: LiveTaskDoc[],
  projects: LiveProjectDoc[],
): PeopleListData {
  const items: PersonListItem[] = people.map((person) => ({
    id: person.id,
    name: person.display_name,
    role: roleLabel(person),
    department: person.organization || '—',
    email: person.email || '',
    status: person.status === 'active' ? 'active' : 'offline',
    teamName: undefined,
    sessionsAttended: personSessions(person, sessions).length,
    tasksAssigned: personTasks(person, tasks).length,
    projectsCount: personProjects(person, projects).length,
  }))
  const departmentOptions = [...new Set(people.map((p) => p.organization).filter((d): d is string => Boolean(d)))].sort()
  return { people: items, departmentOptions }
}

export function livePersonToDetail(
  person: LivePersonDoc,
  sessions: LiveSessionDoc[],
  tasks: LiveTaskDoc[],
  projects: LiveProjectDoc[],
  teams: LiveTeamDoc[],
): PersonDetailData {
  const ps = personSessions(person, sessions)
  const pt = personTasks(person, tasks)
  const pp = personProjects(person, projects)

  const taskItems: SessionTaskItem[] = pt.map((t) => ({
    id: t.id,
    title: t.title,
    assigneeName: person.display_name,
    priority: priorityDbToView(t.priority),
    status: statusDbToView(t.status),
    dueDateLabel: formatDueLabel(t.deadline ?? undefined),
  }))

  return {
    id: person.id,
    name: person.display_name,
    role: roleLabel(person),
    department: person.organization || '—',
    email: person.email || '',
    status: person.status === 'active' ? 'active' : 'offline',
    teamName: teams[0]?.name,
    teamId: teams[0]?.id,
    projects: pp.map((p) => ({ id: p.id, name: p.name, status: mapLiveStatus(p.status), isOwner: p.owner_id === person.user_id })),
    sessions: ps.map(sessionListItem),
    tasks: taskItems,
  }
}
