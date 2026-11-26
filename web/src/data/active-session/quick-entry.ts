import type { NoteTag } from './notes-doc'

/**
 * Reads a quick-capture line into text + tag. Typed prefixes win over the chosen tag:
 *   "[] " / "[ ] " / "/a " → action item · "! " / "/i " → important · "/d " → decision · "/q " → question
 * With no tag at all, a line ending in "?" is a question. Pure — unit tested.
 */
export function parseQuickEntry(raw: string, chosen: NoteTag | null): { text: string; tag: NoteTag | null } {
  let text = raw.trim()
  let tag = chosen
  const prefix = /^(\[\s?\]|!|\/d|\/a|\/q|\/i)\s+/i.exec(text)
  if (prefix) {
    const p = prefix[1]!.toLowerCase()
    tag = p.startsWith('[') || p === '/a' ? 'task' : p === '!' || p === '/i' ? 'important' : p === '/q' ? 'question' : 'decision'
    text = text.slice(prefix[0].length).trim()
  }
  if (!tag && text.endsWith('?')) tag = 'question'
  return { text, tag }
}
