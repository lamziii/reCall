'use client'

/**
 * Meeting Companion — the notepad inside the Document Picture-in-Picture window. That window floats
 * above every other app (Zoom, Meet, slides) and can be dragged anywhere on screen, so it's the
 * Recall notepad to keep next to a call. Another VIEW over the same Active Session: same notes, same
 * live transcript, same recorder. Closing it never stops the recording.
 */
import { MeetingNotepad } from './notepad/meeting-notepad'

export function MeetingCompanion(_props: { onClose: () => void }) {
  return <MeetingNotepad variant="pip" className="h-dvh" />
}
