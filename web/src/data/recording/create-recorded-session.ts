import { getWorkspaceData, saveWorkspaceData } from '../workspace-repository'
import type { SessionRecord } from '../types'
import { saveRecordingAudio } from './audio-storage-service'
import type { FinalizedSegment } from './recording-types'

export interface CreateRecordedSessionInput {
  title: string
  projectId?: string
  language: string
  durationSeconds: number
  segments: FinalizedSegment[]
  audioBlob: Blob | null
  mimeType: string
}

function formatOffsetLabel(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.floor(totalSeconds % 60)
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

/** Saves a completed live recording as a real session in the workspace repository. Returns the new session id. */
export async function createRecordedSession(input: CreateRecordedSessionInput): Promise<string> {
  const data = getWorkspaceData()
  if (!data) throw new Error('No workspace found.')

  const id = crypto.randomUUID()
  const now = new Date()
  const durationMinutes = Math.max(1, Math.round(input.durationSeconds / 60))

  const transcript: SessionRecord['transcript'] = input.segments.map((segment, index) => ({
    id: `${id}-t${index}`,
    speakerName: 'You',
    timestampLabel: formatOffsetLabel(segment.offsetSeconds),
    offsetMinutes: segment.offsetSeconds / 60,
    text: segment.text,
  }))

  // Beta recordings preserve real audio only; never fabricate AI decisions or tasks.

  const session: SessionRecord = {
    id,
    title: input.title.trim() || 'Untitled session',
    projectId: input.projectId || undefined,
    date: now.toISOString(),
    durationMinutes,
    participantIds: [data.workspace.currentUserId],
    status: 'ready',
    summary: 'Recording saved. AI transcription and summaries are unavailable in this beta.',
    decisionIds: [],
    taskIds: [],
    questionIds: [],
    riskIds: [],
    insights: [],
    timeline: [
      { label: 'Session started', offsetMinutes: 0 },
      { label: 'Session ended', offsetMinutes: durationMinutes },
    ],
    transcript,
    source: 'live-recording',
    createdBy: data.workspace.currentUserId,
    language: input.language,
    audio: input.audioBlob ? { mimeType: input.mimeType, durationSeconds: input.durationSeconds } : undefined,
  }

  if (input.audioBlob) {
    await saveRecordingAudio(id, input.audioBlob)
  }

  saveWorkspaceData({
    ...data,
    sessions: [...data.sessions, session],
  })
  return id
}
