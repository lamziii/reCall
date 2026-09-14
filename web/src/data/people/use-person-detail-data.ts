import { useCallback, useEffect, useState } from 'react'
import { getPersonDetailData } from './people-service'
import type { PersonDetailData } from './types'
import { isLiveMode } from '@/data/live/data-mode'
import { useWorkspace } from '@/data/live/workspace-context'
import { getPerson } from '@/data/live/people'
import { getPersonTeams } from '@/data/live/teams'
import { subscribeSessions, subscribeTasks } from '@/data/live/live-store'
import { subscribeProjects } from '@/data/live/projects-store'
import type { LiveProjectDoc, LiveSessionDoc, LiveTaskDoc } from '@/data/live/types'
import { livePersonToDetail } from './live-people-map'

export type PersonDetailState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error' }
  | { status: 'success'; data: PersonDetailData }

export function usePersonDetailData(personId: string | undefined) {
  const { workspaceId } = useWorkspace()
  const [state, setState] = useState<PersonDetailState>({ status: 'loading' })

  const loadDemo = useCallback(() => {
    if (!personId) {
      setState({ status: 'not-found' })
      return
    }
    setState({ status: 'loading' })
    try {
      const result = getPersonDetailData(personId)
      window.setTimeout(() => {
        setState(result && result !== 'not-found' ? { status: 'success', data: result } : { status: 'not-found' })
      }, 200)
    } catch {
      setState({ status: 'error' })
    }
  }, [personId])

  useEffect(() => {
    if (!isLiveMode) {
      loadDemo()
      return
    }
    if (!personId) {
      setState({ status: 'not-found' })
      return
    }
    setState({ status: 'loading' })
    let cancelled = false
    let cleanup = () => {}
    let sessions: LiveSessionDoc[] = []
    let tasks: LiveTaskDoc[] = []
    let projects: LiveProjectDoc[] = []

    Promise.all([getPerson(personId), getPersonTeams(workspaceId, personId)])
      .then(([person, teams]) => {
        if (cancelled) return
        if (!person) {
          setState({ status: 'not-found' })
          return
        }
        const recompute = () => setState({ status: 'success', data: livePersonToDetail(person, sessions, tasks, projects, teams) })
        recompute()
        const unsubS = subscribeSessions(workspaceId, (s) => { sessions = s; recompute() }, () => {})
        const unsubT = subscribeTasks(workspaceId, (t) => { tasks = t; recompute() }, () => {})
        const unsubPr = subscribeProjects(workspaceId, (pr) => { projects = pr; recompute() }, () => {})
        cleanup = () => { unsubS(); unsubT(); unsubPr() }
      })
      .catch(() => { if (!cancelled) setState({ status: 'error' }) })

    return () => {
      cancelled = true
      cleanup()
    }
  }, [personId, workspaceId, loadDemo])

  return { state, refetch: loadDemo }
}
