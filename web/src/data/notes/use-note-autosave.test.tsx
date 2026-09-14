// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readNoteDraft, useNoteAutosave } from './use-note-autosave'
import { EMPTY_DOC } from '@/data/active-session/notes-doc'
beforeEach(() => { localStorage.clear(); vi.useFakeTimers() })
afterEach(() => { cleanup(); vi.useRealTimers() })
describe('durable note autosave', () => {
  it('retains failed writes and lets the user retry', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
    const { result } = renderHook(() => useNoteAutosave('alice:note-a', save))
    act(() => result.current.stage({ title: 'Keep this draft' }))
    expect(readNoteDraft('alice:note-a')?.title).toBe('Keep this draft')
    await act(async () => { await result.current.flush() })
    expect(result.current.status).toBe('error')
    expect(readNoteDraft('alice:note-a')?.title).toBe('Keep this draft')
    await act(async () => { await result.current.flush() })
    expect(result.current.status).toBe('saved')
    expect(readNoteDraft('alice:note-a')).toBeNull()
  })
  it('serializes overlapping edits without losing pending title/content on reload', async () => {
    let finish!: () => void
    const save = vi.fn().mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve })).mockResolvedValue(undefined)
    const { result } = renderHook(() => useNoteAutosave('alice:note-a', save))
    act(() => result.current.stage({ title: 'Title' }))
    let flush!: Promise<boolean>
    act(() => { flush = result.current.flush() })
    act(() => result.current.stage({ doc: EMPTY_DOC }))
    expect(readNoteDraft('alice:note-a')).toEqual({ title: 'Title', doc: EMPTY_DOC })
    expect(save).toHaveBeenCalledTimes(1)
    await act(async () => { finish(); await flush })
    expect(save.mock.calls).toEqual([[{ title: 'Title' }], [{ doc: EMPTY_DOC }]])
    expect(result.current.status).toBe('saved')
    expect(readNoteDraft('alice:note-a')).toBeNull()
  })
  it('flushes a departed note under its own id and never writes it into the next note', async () => {
    const saveA = vi.fn().mockResolvedValue(undefined)
    const first = renderHook(() => useNoteAutosave('alice:note-a', saveA))
    act(() => first.result.current.stage({ title: 'For A only' }))
    first.unmount()
    const saveB = vi.fn().mockResolvedValue(undefined)
    const second = renderHook(() => useNoteAutosave('alice:note-b', saveB))
    await act(async () => { await second.result.current.flush() })
    expect(saveA).toHaveBeenCalledWith({ title: 'For A only' })
    expect(saveB).not.toHaveBeenCalled()
  })
  it('recovers scoped drafts without submitting them before the note has loaded', () => {
    localStorage.setItem('alice:note-a', JSON.stringify({ title: 'Recovered' }))
    const save = vi.fn()
    const { result } = renderHook(() => useNoteAutosave('alice:note-a', save))
    expect(result.current.initialDraft).toEqual({ title: 'Recovered' })
    expect(save).not.toHaveBeenCalled()
    expect(readNoteDraft('bob:note-a')).toBeNull()
  })
  it('never clears a newer draft saved by another tab', async () => {
    const save = vi.fn().mockImplementation(async () => { localStorage.setItem('alice:note-a', JSON.stringify({ title: 'Newer tab' })) })
    const { result } = renderHook(() => useNoteAutosave('alice:note-a', save))
    act(() => result.current.stage({ title: 'This tab' }))
    await act(async () => { await result.current.flush() })
    expect(readNoteDraft('alice:note-a')?.title).toBe('Newer tab')
  })
})
