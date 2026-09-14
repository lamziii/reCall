// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({
  push: vi.fn(), create: vi.fn(), put: vi.fn(), update: vi.fn(), start: vi.fn(), stop: vi.fn(),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push }), usePathname: () => '/app/record' }))
vi.mock('@/lib/auth/auth-context', () => ({ useAuth: () => ({ user: { id: 'alice' } }) }))
vi.mock('@/data/live/workspace-context', () => ({ useWorkspace: () => ({ workspaceId: 'ws-alice' }) }))
vi.mock('@/lib/firebase/firestore', () => ({ getDb: () => ({}) }))
vi.mock('firebase/firestore', () => ({ doc: () => ({}), updateDoc: mocks.update, serverTimestamp: () => ({}) }))
vi.mock('@/data/live/live-store', () => ({ createSession: mocks.create }))
vi.mock('@/data/live/local-audio', () => ({ putLocalAudio: mocks.put }))
vi.mock('./local-notes', () => ({ putLocalNote: vi.fn().mockResolvedValue(undefined), deleteLocalNote: vi.fn().mockResolvedValue(undefined) }))
vi.mock('./notes-store', () => ({ saveSessionNote: vi.fn().mockResolvedValue(undefined) }))
vi.mock('@/data/recording/use-audio-recorder', () => ({ useAudioRecorder: () => ({ status: 'idle', start: mocks.start, stop: mocks.stop, elapsedSeconds: 0, errorMessage: null }) }))
import { ActiveSessionProvider, useActiveSession } from './active-session-context'
const setup = { title: 'Test recording', sessionType: 'Meeting', projectName: null, participants: [], preNotes: null, expectedLanguages: ['en'] }
beforeEach(() => {
  vi.clearAllMocks(); mocks.create.mockResolvedValue('session-a'); mocks.start.mockResolvedValue(true); mocks.update.mockResolvedValue(undefined); mocks.put.mockResolvedValue(undefined)
  mocks.stop.mockResolvedValue({ blob: new Blob(['audio']), durationSeconds: 3, mimeType: 'audio/webm' })
})
afterEach(cleanup)
it('retains audio after a failed local save and retries without stopping again', async () => {
  mocks.put.mockRejectedValueOnce(new Error('disk full'))
  const { result } = renderHook(useActiveSession, { wrapper: ActiveSessionProvider })
  await act(async () => { await result.current.start(setup); await result.current.end() })
  expect(result.current.status).toBe('failed')
  expect(result.current.hasPendingAudio).toBe(true)
  expect(mocks.push).not.toHaveBeenCalled()
  await act(async () => { await result.current.end() })
  expect(mocks.stop).toHaveBeenCalledOnce()
  expect(mocks.put).toHaveBeenCalledTimes(2)
  expect(result.current.status).toBe('idle')
  expect(mocks.push).toHaveBeenCalledWith('/app/sessions/session-a')
})
it('retains audio and metadata until a failed finalization can be retried', async () => {
  mocks.update.mockRejectedValueOnce(new Error('offline'))
  const { result } = renderHook(useActiveSession, { wrapper: ActiveSessionProvider })
  await act(async () => { await result.current.start(setup); await result.current.end() })
  expect(result.current.hasPendingAudio).toBe(true)
  expect(mocks.push).not.toHaveBeenCalled()
  await act(async () => { await result.current.end() })
  expect(mocks.push).toHaveBeenCalledOnce()
})
it('allows retry after a denied microphone without a dead failed state', async () => {
  mocks.start.mockResolvedValueOnce(false)
  const { result } = renderHook(useActiveSession, { wrapper: ActiveSessionProvider })
  await act(async () => { await result.current.start(setup) })
  expect(result.current.status).toBe('failed')
  await act(async () => { await result.current.start(setup) })
  expect(result.current.status).toBe('recording')
})
