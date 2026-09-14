import { useCallback, useEffect, useState } from 'react'
import { getPeopleListData } from './people-service'
import type { PeopleListData } from './types'
import { isLiveMode } from '@/data/live/data-mode'
import { useWorkspace } from '@/data/live/workspace-context'
import { subscribePeople } from '@/data/live/people'
import { subscribeSessions, subscribeTasks } from '@/data/live/live-store'
import { subscribeProjects } from '@/data/live/projects-store'
import type { LivePersonDoc, LiveProjectDoc, LiveSessionDoc, LiveTaskDoc } from '@/data/live/types'
import { livePeopleToListData } from './live-people-map'

export type PeopleListState =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error' }
  | { status: 'success'; data: PeopleListData }

export function usePeopleListData() {
  const { workspaceId } = useWorkspace()
  const [state, setState] = useState<PeopleListState>({ status: 'loading' })
  const [nonce, setNonce] = useState(0)
  const refetch = useCallback(() => setNonce((n) => n + 1), [])

  const loadDemo = useCallback(() => {
    setState({ status: 'loading' })
    try {
      const data = getPeopleListData()
      window.setTimeout(() => {
        setState(data ? { status: 'success', data } : { status: 'empty' })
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
    let people: LivePersonDoc[] = []
    let sessions: LiveSessionDoc[] = []
    let tasks: LiveTaskDoc[] = []
    let projects: LiveProjectDoc[] = []
    let peopleReady = false
    const recompute = () => {
      if (!peopleReady) return
      const data = livePeopleToListData(people, sessions, tasks, projects)
      setState(data.people.length ? { status: 'success', data } : { status: 'empty' })
    }
    const unsubP = subscribePeople(workspaceId, (p) => { people = p; peopleReady = true; recompute() }, () => setState({ status: 'error' }))
    const unsubS = subscribeSessions(workspaceId, (s) => { sessions = s; recompute() }, () => {})
    const unsubT = subscribeTasks(workspaceId, (t) => { tasks = t; recompute() }, () => {})
    const unsubPr = subscribeProjects(workspaceId, (pr) => { projects = pr; recompute() }, () => {})
    return () => { unsubP(); unsubS(); unsubT(); unsubPr() }
  }, [workspaceId, loadDemo, nonce])

  return { state, refetch }
}
