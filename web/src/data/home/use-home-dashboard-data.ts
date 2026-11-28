import { useCallback, useEffect, useMemo, useState } from 'react'
import { getHomeDashboardData } from './home-dashboard-service'
import type { HomeDashboardData } from './types'
import { isLiveMode } from '@/data/live/data-mode'
import { useWorkspace } from '@/data/live/workspace-context'
import { subscribeSessions, subscribeTasks } from '@/data/live/live-store'
import { toLiveHomeData } from '@/data/live/dashboard-mappers'
import type { LiveSessionDoc, LiveTaskDoc } from '@/data/live/types'

export type HomeDashboardState =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error' }
  | { status: 'success'; data: HomeDashboardData }

function readDemo(): HomeDashboardState {
  try {
    const data = getHomeDashboardData()
    return data ? { status: 'success', data } : { status: 'empty' }
  } catch {
    return { status: 'error' }
  }
}

/**
 * Home's lists. Two backends: live Firestore (sessions + tasks snapshots) or the localStorage
 * sample workspace (demo mode). All hooks run unconditionally; only the bodies branch on the
 * stable `isLiveMode` constant. "empty" means the workspace has no sessions at all yet.
 */
export function useHomeDashboardData() {
  const { workspaceId } = useWorkspace()
  const [demo, setDemo] = useState<HomeDashboardState>(() => (isLiveMode ? { status: 'loading' } : readDemo()))
  // null until the first sessions snapshot arrives, so a slow load never flashes the empty state.
  const [sessions, setSessions] = useState<LiveSessionDoc[] | null>(null)
  const [tasks, setTasks] = useState<LiveTaskDoc[]>([])
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!isLiveMode) return
    const unsubSessions = subscribeSessions(workspaceId, setSessions, () => setFailed(true))
    const unsubTasks = subscribeTasks(workspaceId, setTasks, () => {})
    return () => {
      unsubSessions()
      unsubTasks()
    }
  }, [workspaceId, attempt])

  const live = useMemo<HomeDashboardState>(() => {
    if (failed) return { status: 'error' }
    if (!sessions) return { status: 'loading' }
    if (sessions.length === 0) return { status: 'empty' }
    return { status: 'success', data: toLiveHomeData(sessions, tasks) }
  }, [failed, sessions, tasks])

  const refetch = useCallback(() => {
    if (!isLiveMode) {
      setDemo(readDemo())
      return
    }
    setFailed(false)
    setSessions(null)
    setAttempt((a) => a + 1)
  }, [])

  return { state: isLiveMode ? live : demo, refetch }
}
