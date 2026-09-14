import { useCallback, useEffect, useState } from 'react'
import { getTeamsListData } from './teams-service'
import type { TeamsListData } from './types'
import { isLiveMode } from '@/data/live/data-mode'
import { useWorkspace } from '@/data/live/workspace-context'
import { subscribeTeams, subscribeTeamMembers } from '@/data/live/teams'
import { subscribePeople } from '@/data/live/people'
import { subscribeSessions } from '@/data/live/live-store'
import { subscribeProjects } from '@/data/live/projects-store'
import type { LivePersonDoc, LiveProjectDoc, LiveSessionDoc, LiveTeamDoc, LiveTeamMemberDoc } from '@/data/live/types'
import { liveTeamToListItem } from './live-teams-map'

export type TeamsListState =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error' }
  | { status: 'success'; data: TeamsListData }

export function useTeamsListData() {
  const { workspaceId } = useWorkspace()
  const [state, setState] = useState<TeamsListState>({ status: 'loading' })
  const [nonce, setNonce] = useState(0)
  const refetch = useCallback(() => setNonce((n) => n + 1), [])

  const loadDemo = useCallback(() => {
    setState({ status: 'loading' })
    try {
      const data = getTeamsListData()
      window.setTimeout(() => {
        setState(data && data.teams.length > 0 ? { status: 'success', data } : { status: 'empty' })
      }, 250)
    } catch {
      setState({ status: 'error' })
    }
  }, [])

  useEffect(() => {
    if (!isLiveMode) {
      loadDemo()
      return
    }
    setState({ status: 'loading' })
    let teams: LiveTeamDoc[] = []
    let people: LivePersonDoc[] = []
    let sessions: LiveSessionDoc[] = []
    let projects: LiveProjectDoc[] = []
    let memberUnsubs: (() => void)[] = []
    const membersByTeam = new Map<string, LiveTeamMemberDoc[]>()
    let teamsReady = false

    const recompute = () => {
      if (!teamsReady) return
      const items = teams.map((t) =>
        liveTeamToListItem(t, (membersByTeam.get(t.id) ?? []).map((m) => m.person_id), people, projects, sessions),
      )
      setState(items.length ? { status: 'success', data: { teams: items } } : { status: 'empty' })
    }

    const subscribeMembers = () => {
      memberUnsubs.forEach((u) => u())
      memberUnsubs = teams.map((t) =>
        subscribeTeamMembers(t.id, (m) => { membersByTeam.set(t.id, m); recompute() }, () => {}),
      )
    }

    const unsubTeams = subscribeTeams(
      workspaceId,
      (t) => { teams = t; teamsReady = true; subscribeMembers(); recompute() },
      () => setState({ status: 'error' }),
    )
    const unsubPeople = subscribePeople(workspaceId, (p) => { people = p; recompute() }, () => {})
    const unsubSessions = subscribeSessions(workspaceId, (s) => { sessions = s; recompute() }, () => {})
    const unsubProjects = subscribeProjects(workspaceId, (pr) => { projects = pr; recompute() }, () => {})
    return () => {
      unsubTeams()
      unsubPeople()
      unsubSessions()
      unsubProjects()
      memberUnsubs.forEach((u) => u())
    }
  }, [workspaceId, loadDemo, nonce])

  return { state, refetch }
}
