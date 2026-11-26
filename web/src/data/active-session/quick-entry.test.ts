import { describe, expect, it } from 'vitest'
import { parseQuickEntry } from './quick-entry'

describe('parseQuickEntry', () => {
  it('keeps a plain note untagged', () => {
    expect(parseQuickEntry('  Sarah joins late ', null)).toEqual({ text: 'Sarah joins late', tag: null })
  })

  it('uses the chosen tag', () => {
    expect(parseQuickEntry('Ship on Monday', 'decision')).toEqual({ text: 'Ship on Monday', tag: 'decision' })
  })

  it('reads typed prefixes', () => {
    expect(parseQuickEntry('[] send the deck', null)).toEqual({ text: 'send the deck', tag: 'task' })
    expect(parseQuickEntry('[ ] send the deck', null)).toEqual({ text: 'send the deck', tag: 'task' })
    expect(parseQuickEntry('! pricing is the blocker', null)).toEqual({ text: 'pricing is the blocker', tag: 'important' })
    expect(parseQuickEntry('/d go with plan B', null)).toEqual({ text: 'go with plan B', tag: 'decision' })
    expect(parseQuickEntry('/q who owns QA', null)).toEqual({ text: 'who owns QA', tag: 'question' })
  })

  it('treats a line ending in ? as a question unless tagged otherwise', () => {
    expect(parseQuickEntry('does legal need to see it?', null)).toEqual({ text: 'does legal need to see it?', tag: 'question' })
    expect(parseQuickEntry('can you send it?', 'task')).toEqual({ text: 'can you send it?', tag: 'task' })
  })
})
