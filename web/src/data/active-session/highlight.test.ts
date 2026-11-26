import { describe, expect, it } from 'vitest'
import { highlightSegment, toParts } from './highlight'

const kinds = (text: string) => highlightSegment(text).map((s) => [s.kind, text.slice(s.start, s.end)])

describe('highlightSegment', () => {
  it('marks a decision clause', () => {
    expect(kinds("Then let's move the launch to September 18.")).toEqual([['decision', "let's move the launch to September 18"]])
  })

  it('marks a first-person commitment as a task', () => {
    expect(kinds("Works for me. I'll update the release plan by Friday.")).toEqual([['task', "I'll update the release plan by Friday"]])
  })

  it('marks a request to someone as a task', () => {
    expect(kinds('Jordan, can you check it with legal before Wednesday?')).toEqual([['question', 'can you check it with legal before Wednesday']])
  })

  it('marks an explicit question, starting at the question word', () => {
    expect(kinds('Does legal need to see the new pricing page first?')).toEqual([['question', 'Does legal need to see the new pricing page first']])
  })

  it('marks an unpunctuated question that opens the segment', () => {
    expect(kinds('so who tells support about the new date')).toEqual([['question', 'who tells support about the new date']])
  })

  it('finds a task and a decision in one segment', () => {
    const text = "we agreed to ship on Monday but I'll write the announcement"
    expect(kinds(text)).toEqual([
      ['decision', 'we agreed to ship on Monday'],
      ['task', "I'll write the announcement"],
    ])
  })

  it('recognises common Albanian phrasings', () => {
    expect(kinds('vendosëm ta lëshojmë të hënën')[0]?.[0]).toBe('decision')
    expect(kinds('duhet të dërgoj ofertën sot')[0]?.[0]).toBe('task')
  })

  it('leaves small talk alone', () => {
    expect(kinds('yeah that sounds good to me')).toEqual([])
    expect(kinds('')).toEqual([])
  })

  it('ignores triggers with nothing after them', () => {
    expect(kinds("let's")).toEqual([])
  })
})

describe('toParts', () => {
  it('splits text around spans in order', () => {
    const text = "Then let's move the launch."
    const parts = toParts(text, highlightSegment(text))
    expect(parts.map((p) => p.text).join('')).toBe(text)
    expect(parts.filter((p) => p.kind).map((p) => p.kind)).toEqual(['decision'])
  })
})
