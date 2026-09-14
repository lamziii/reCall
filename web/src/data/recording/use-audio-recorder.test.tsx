// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAudioRecorder } from './use-audio-recorder'

class Recorder {
  static fail = false
  static isTypeSupported() { return true }
  static instances: Recorder[] = []
  state = 'inactive'
  mimeType = 'audio/webm'
  ondataavailable: ((event: { data: Blob }) => void) | null = null
  onstop: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor() { if (Recorder.fail) throw new Error('device failure'); Recorder.instances.push(this) }
  start() { this.state = 'recording' }
  pause() { this.state = 'paused' }
  resume() { this.state = 'recording' }
  stop() {
    this.state = 'inactive'
    queueMicrotask(() => { this.ondataavailable?.({ data: new Blob(['captured']) }); this.onstop?.() })
  }
}
const track = { stop: vi.fn(), label: 'Test microphone', onended: null as (() => void) | null }
const stream = { getTracks: () => [track], getAudioTracks: () => [track] }
const getUserMedia = vi.fn()
beforeEach(() => {
  vi.clearAllMocks(); Recorder.fail = false; Recorder.instances = []; track.onended = null
  vi.stubGlobal('MediaRecorder', Recorder)
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
  getUserMedia.mockResolvedValue(stream)
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers() })
describe('recording lifecycle', () => {
  it('handles denied microphone access and can retry', async () => {
    getUserMedia.mockRejectedValueOnce(new DOMException('denied', 'NotAllowedError'))
    const { result } = renderHook(useAudioRecorder)
    await act(async () => { expect(await result.current.start()).toBe(false) })
    expect(result.current.status).toBe('error')
    expect(result.current.errorMessage).toContain('microphone access')
    await act(async () => { expect(await result.current.start()).toBe(true) })
    expect(result.current.status).toBe('recording')
  })
  it('deduplicates starts while permission is pending and releases late media after cancellation', async () => {
    let grant!: (value: typeof stream) => void
    getUserMedia.mockReturnValueOnce(new Promise((resolve) => { grant = resolve }))
    const { result } = renderHook(useAudioRecorder)
    let starting!: Promise<boolean>
    act(() => { starting = result.current.start() })
    await act(async () => { expect(await result.current.start()).toBe(false); await result.current.stop() })
    await act(async () => { grant(stream); expect(await starting).toBe(false) })
    expect(getUserMedia).toHaveBeenCalledOnce()
    expect(track.stop).toHaveBeenCalledOnce()
    expect(Recorder.instances).toHaveLength(0)
  })
  it('releases a microphone granted after unmount', async () => {
    let grant!: (value: typeof stream) => void
    getUserMedia.mockReturnValueOnce(new Promise((resolve) => { grant = resolve }))
    const { result, unmount } = renderHook(useAudioRecorder)
    let starting!: Promise<boolean>
    act(() => { starting = result.current.start() })
    unmount()
    grant(stream)
    expect(await starting).toBe(false)
    expect(track.stop).toHaveBeenCalledOnce()
  })
  it('releases media when construction fails', async () => {
    Recorder.fail = true
    const { result } = renderHook(useAudioRecorder)
    await act(async () => { expect(await result.current.start()).toBe(false) })
    expect(track.stop).toHaveBeenCalledOnce()
    expect(result.current.status).toBe('error')
  })
  it('returns the same final audio for concurrent stops and subsequent retries', async () => {
    const { result } = renderHook(useAudioRecorder)
    await act(async () => { await result.current.start() })
    await act(async () => {
      const first = result.current.stop()
      const second = result.current.stop()
      expect(first).toBe(second)
      expect((await first)?.blob.size).toBe(8)
      expect(await result.current.stop()).toBe(await first)
    })
    expect(result.current.status).toBe('stopped')
    expect(track.stop).toHaveBeenCalledOnce()
  })
  it('keeps captured audio after device removal', async () => {
    const { result } = renderHook(useAudioRecorder)
    await act(async () => { await result.current.start() })
    await act(async () => { track.onended?.(); await Promise.resolve() })
    expect(result.current.errorMessage).toContain('disconnected')
    expect((await result.current.stop())?.blob.size).toBe(8)
  })
  it('excludes paused time from recording duration', async () => {
    vi.useFakeTimers({ toFake: ['performance', 'setInterval', 'clearInterval'] })
    const { result } = renderHook(useAudioRecorder)
    await act(async () => { await result.current.start() })
    act(() => { vi.advanceTimersByTime(1500); result.current.pause(); vi.advanceTimersByTime(5000); result.current.resume(); vi.advanceTimersByTime(1500) })
    await act(async () => { expect((await result.current.stop())?.durationSeconds).toBe(3) })
  })
})
