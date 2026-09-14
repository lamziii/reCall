// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AI_BETA_MESSAGE, isGuestSession, GUEST_KEY } from './beta'
import { requestSessionReview, requestTranscription, requestVoiceTranscription } from './firebase/functions'
import { streamRecallAiChat } from './ai/recall-ai-client'

afterEach(() => { sessionStorage.clear(); vi.unstubAllGlobals() })
describe('public beta boundaries', () => {
  it('requires explicit guest entry in this browser session', () => {
    expect(isGuestSession()).toBe(false)
    localStorage.setItem(GUEST_KEY, 'true')
    expect(isGuestSession()).toBe(false)
    sessionStorage.setItem(GUEST_KEY, 'true')
    expect(isGuestSession()).toBe(true)
    localStorage.removeItem(GUEST_KEY)
  })
  it('blocks every AI endpoint before authentication, upload, or network access', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await expect(requestTranscription('session', new Blob(['test']))).rejects.toThrow(AI_BETA_MESSAGE)
    await expect(requestVoiceTranscription(new Blob(['test']))).rejects.toThrow(AI_BETA_MESSAGE)
    await expect(requestSessionReview('session', 'Test transcript')).rejects.toThrow(AI_BETA_MESSAGE)
    await expect(streamRecallAiChat({ messages: [], workspaceId: 'test', context: { route: '/app', entityType: null, entityId: null, entityTitle: null }, signal: new AbortController().signal, onEvent: vi.fn() })).rejects.toThrow(AI_BETA_MESSAGE)
    expect(fetch).not.toHaveBeenCalled()
  })
})
