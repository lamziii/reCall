import { useCallback, useEffect, useState } from 'react'
import { getTeamDetailData } from './teams-service'
import type { TeamDetailData } from './types'
import { isLiveMode } from '@/data/live/data-mode'
import { useWorkspace } from '@/data/live/workspace-context'
import { subscribeTeam, subscribeTeamMembers } from '@/data/live/teams'
import { subscribePeople } from '@/data/live/people'
import { subscribeSessions } from '@/data/live/live-store'
import { subscribeProjects } from '@/data/live/projects-store'
import type { LivePersonDoc, LiveProjectDoc, LiveSessionDoc, LiveTeamDoc, LiveTeamMemberDoc } from '@/data/live/types'
import { liveTeamToDetail } from './live-teams-map'

export type TeamDetailState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error' }
  | { status: 'success'; data: TeamDetailData }

export function useTeamDetailData(teamId: string | undefined) {
  const { workspaceId } = useWorkspace()
  const [state, setState] = useState<TeamDetailState>({ status: 'loading' })

  const loadDemo = useCallback(() => {
    if (!teamId) {
      setState({ status: 'not-found' })
      return
    }
    setState({ status: 'loading' })
    try {
      const result = getTeamDetailData(teamId)
      window.setTimeout(() => {
        setState(result && result !== 'not-found' ? { status: 'success', data: result } : { status: 'not-found' })
      }, 200)
    } catch {
      setState({ status: 'error' })
    }
  }, [teamId])

  useEffect(() => {
    if (!isLiveMode) {
      loadDemo()
      return
    }
    if (!teamId) {
      setState({ status: 'not-found' })
      return
    }
    setState({ status: 'loading' })
    let team: LiveTeamDoc | null = null
    let teamResolved = false
    let members: LiveTeamMemberDoc[] = []
    let people: LivePersonDoc[] = []
    let sessions: LiveSessionDoc[] = []
    let projects: LiveProjectDoc[] = []

    const recompute = () => {
      if (!teamResolved) return
      if (!team) {
        setState({ status: 'not-found' })
        return
      }
      setState({
        status: 'success',
        data: liveTeamToDetail(team, members.map((m) => m.person_id), people, projects, sessions),
      })
    }

    const unsubTeam = subscribeTeam(teamId, (t) => { team = t; teamResolved = true; recompute() }, () => setState({ status: 'error' }))
    const unsubMembers = subscribeTeamMembers(teamId, (m) => { members = m; recompute() }, () => {})
    const unsubPeople = subscribePeople(workspaceId, (p) => { people = p; recompute() }, () => {})
    const unsubSessions = subscribeSessions(workspaceId, (s) => { sessions = s; recompute() }, () => {})
    const unsubProjects = subscribeProjects(workspaceId, (pr) => { projects = pr; recompute() }, () => {})
    return () => {
      unsubTeam()
      unsubMembers()
      unsubPeople()
      unsubSessions()
      unsubProjects()
    }
  }, [teamId, workspaceId, loadDemo])

  return { state, refetch: loadDemo }
}
