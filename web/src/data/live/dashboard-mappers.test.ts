import { describe, expect, it } from 'vitest'
import type { Timestamp } from 'firebase/firestore'
import { toLiveHomeData } from './dashboard-mappers'
import type { LiveSessionDoc, LiveTaskDoc } from './types'

const NOW = new Date('2026-11-28T12:00:00')
const ts = (iso: string) => ({ toDate: () => new Date(iso) }) as unknown as Timestamp
const hoursFromNow = (h: number) => new Date(NOW.getTime() + h * 3_600_000).toISOString()

function session(id: string, patch: Partial<LiveSessionDoc> = {}): LiveSessionDoc {
  return {
    id,
    workspace_id: 'ws-1',
    title: `Session ${id}`,
    created_at: ts(hoursFromNow(-1)),
    transcription_status: 'complete',
    review_status: 'completed',
    ...patch,
  } as LiveSessionDoc
}

function task(id: string, patch: Partial<LiveTaskDoc>): LiveTaskDoc {
  return {
    id,
    workspace_id: 'ws-1',
    project_id: null,
    session_id: null,
    title: `Task ${id}`,
    owner: 'Unassigned',
    deadline: null,
    priority: 'gray',
    status: 'todo',
    ...patch,
  }
}

describe('toLiveHomeData', () => {
  it('lists upcoming meetings soonest first, keeping one that started a few minutes ago', () => {
    const scheduled = (id: string, h: number) => session(id, { status: 'scheduled', scheduled_at: ts(hoursFromNow(h)) })
    const data = toLiveHomeData([scheduled('later', 26), scheduled('soon', 2), scheduled('running-late', -0.25), scheduled('missed', -3)], [], NOW)
    expect(data.upcoming.map((s) => s.id)).toEqual(['running-late', 'soon', 'later'])
    expect(data.upcoming[0].dayLabel).toBe('Today')
    expect(data.upcoming[2].dayLabel).toBe('Tomorrow')
  })

  it('keeps scheduled meetings out of Recent and lists the newest session first', () => {
    const data = toLiveHomeData(
      [
        session('old', { created_at: ts(hoursFromNow(-30)) }),
        session('new', { created_at: ts(hoursFromNow(-1)), title: '  ', duration_seconds: 4500 }),
        session('plan', { status: 'scheduled', scheduled_at: ts(hoursFromNow(5)) }),
      ],
      [],
      NOW,
    )
    expect(data.recentSessions.map((s) => s.id)).toEqual(['new', 'old'])
    expect(data.recentSessions[0]).toMatchObject({ title: 'Untitled session', dayLabel: 'Today', durationLabel: '1h 15m' })
    expect(data.recentSessions[1]).toMatchObject({ dayLabel: 'Yesterday', durationLabel: '' })
  })

  it('counts open tasks that are overdue or due today', () => {
    const data = toLiveHomeData(
      [session('a')],
      [
        task('overdue', { deadline: hoursFromNow(-48) }),
        task('today', { deadline: hoursFromNow(6) }),
        task('done', { deadline: hoursFromNow(-48), status: 'done' }),
        task('next-week', { deadline: hoursFromNow(24 * 7) }),
        task('no-date', { priority: 'red' }),
      ],
      NOW,
    )
    expect(data.followUps).toEqual({ decisionsToReview: 0, tasksDue: 2 })
  })
})
