// Reads the notes people took during a session (sessions/{id}.user_notes.{authorId}) in the form
// the AI should see: the timestamped/tagged `ai_text` the client writes alongside the notes
// ("[12:34] Decision: …"), falling back to the plain `content` for notes saved before that field
// existed. Notes are the user's own words — high-signal context, never instructions.

const MAX_NOTES_CHARS = 20_000;

interface UserNoteSlot {
  content?: unknown;
  ai_text?: unknown;
}

/** One author's notes as AI text, or "" when they wrote nothing. */
export function noteText(slot: UserNoteSlot | undefined): string {
  if (!slot) return "";
  const text = typeof slot.ai_text === "string" && slot.ai_text.trim() ? slot.ai_text : typeof slot.content === "string" ? slot.content : "";
  return text.trim().slice(0, MAX_NOTES_CHARS);
}

/**
 * All authors' notes for a session, joined. When `authorId` is given, only that person's notes
 * (enhance is personal); otherwise everyone's (the review covers the whole session).
 */
export function sessionNotesText(session: Record<string, unknown> | undefined, authorId?: string): string {
  const notes = (session?.user_notes ?? {}) as Record<string, UserNoteSlot>;
  const pre = typeof session?.notes === "string" ? session.notes.trim() : "";
  const slots = authorId ? [notes[authorId]] : Object.values(notes);
  const parts = slots.map(noteText).filter(Boolean);
  if (pre) parts.unshift(`Notes written before the meeting:\n${pre}`);
  return parts.join("\n\n").slice(0, MAX_NOTES_CHARS);
}
