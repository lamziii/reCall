'use client'

/**
 * The record page while a session is live: the full notepad (title, quick capture, notes) beside
 * the live transcript. Same notes store as the floating notepad and the PiP companion.
 */
import { MeetingNotepad } from './notepad/meeting-notepad'

export function NotesNotebook() {
  return <MeetingNotepad variant="page" />
}
