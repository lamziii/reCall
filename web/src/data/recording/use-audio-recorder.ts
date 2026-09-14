import { useCallback, useEffect, useRef, useState } from 'react'
import type { AudioRecorderResult, RecordingStatus } from './recording-types'

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']
function messageForError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No microphone was detected. Connect a microphone and try again.'
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Recall needs microphone access to record this session. Allow microphone access in your browser settings and try again.'
  return 'Recording was interrupted. Please try again.'
}

/** One recorder, one permission request and one final result per recording. */
export function useAudioRecorder() {
  const [status, setStatus] = useState<RecordingStatus>('idle')
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [deviceLabel, setDeviceLabel] = useState<string | null>(null)
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startedAt = useRef(0)
  const elapsedMs = useRef(0)
  const running = useRef(false)
  const generation = useRef(0)
  const requesting = useRef(false)
  const stopping = useRef(false)
  const result = useRef<Promise<AudioRecorderResult | null> | null>(null)

  const stopTimer = useCallback(() => {
    if (running.current) elapsedMs.current += performance.now() - startedAt.current
    running.current = false
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = null
  }, [])
  const startTimer = useCallback(() => {
    startedAt.current = performance.now()
    running.current = true
    timerRef.current = setInterval(() => setElapsedSeconds(Math.floor((elapsedMs.current + performance.now() - startedAt.current) / 1000)), 250)
  }, [])
  const releaseMedia = useCallback(() => {
    stopTimer()
    const recorder = recorderRef.current
    recorderRef.current = null
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    streamRef.current?.getTracks().forEach((track) => { track.onended = null; track.stop() })
    streamRef.current = null
    void audioContextRef.current?.close().catch(() => {})
    audioContextRef.current = null
    setAnalyserNode(null)
  }, [stopTimer])
  useEffect(() => () => { generation.current++; requesting.current = false; releaseMedia() }, [releaseMedia])

  const start = useCallback(async (): Promise<boolean> => {
    if (requesting.current || recorderRef.current) return false
    const current = ++generation.current
    requesting.current = true
    stopping.current = false
    result.current = null
    setErrorMessage(null)
    setStatus('requesting-permission')
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        throw new Error('unsupported')
      }
      const mimeType = MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type))
      if (!mimeType) throw new Error('unsupported')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (current !== generation.current) { stream.getTracks().forEach((track) => track.stop()); return false }
      streamRef.current = stream
      setDeviceLabel(stream.getAudioTracks()[0]?.label || 'Default microphone')
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 })
      recorderRef.current = recorder
      const chunks: Blob[] = []
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data) }
      result.current = new Promise((resolve) => {
        recorder.onstop = () => {
          stopTimer()
          const blob = new Blob(chunks, { type: recorder.mimeType || mimeType })
          const recorded = { blob, mimeType: blob.type, durationSeconds: Math.floor(elapsedMs.current / 1000) }
          if (current === generation.current) { releaseMedia(); setStatus('stopped') }
          resolve(recorded)
        }
      })
      recorder.onerror = () => {
        setErrorMessage('Recording was interrupted. Captured audio is being saved.')
        if (recorder.state !== 'inactive') recorder.stop()
      }
      for (const track of stream.getAudioTracks()) track.onended = () => {
        setErrorMessage('The microphone disconnected. Captured audio is being saved.')
        if (recorder.state !== 'inactive') recorder.stop()
      }
      // Levels are optional: an AudioContext failure must not discard a working recorder.
      try {
        const context = new AudioContext()
        audioContextRef.current = context
        const analyser = context.createAnalyser()
        analyser.fftSize = 256
        context.createMediaStreamSource(stream).connect(analyser)
        setAnalyserNode(analyser)
      } catch { /* recording remains available without visualization */ }
      elapsedMs.current = 0
      setElapsedSeconds(0)
      recorder.start(250)
      startTimer()
      setStatus('recording')
      return true
    } catch (error) {
      if (current !== generation.current) return false
      generation.current++
      requesting.current = false
      releaseMedia()
      result.current = null
      setStatus('error')
      setErrorMessage(error instanceof Error && error.message === 'unsupported'
        ? 'Audio recording is not supported in this browser. Try the latest version of Chrome, Edge, or Safari.'
        : messageForError(error))
      return false
    } finally {
      if (current === generation.current) requesting.current = false
    }
  }, [releaseMedia, startTimer, stopTimer])

  const pause = useCallback(() => {
    if (recorderRef.current?.state !== 'recording' || stopping.current) return
    recorderRef.current.pause()
    stopTimer()
    setStatus('paused')
  }, [stopTimer])
  const resume = useCallback(() => {
    if (recorderRef.current?.state !== 'paused' || stopping.current) return
    recorderRef.current.resume()
    startTimer()
    setStatus('recording')
  }, [startTimer])
  const stop = useCallback((): Promise<AudioRecorderResult | null> => {
    if (requesting.current) { generation.current++; requesting.current = false }
    const recorder = recorderRef.current
    if (recorder && recorder.state !== 'inactive' && !stopping.current) {
      stopping.current = true
      setStatus('stopping')
      stopTimer()
      recorder.stop()
    } else if (!result.current) {
      releaseMedia()
      setStatus('stopped')
    }
    // Includes the final dataavailable event, even for duplicate stop or a disconnected mic.
    return result.current ?? Promise.resolve(null)
  }, [releaseMedia, stopTimer])
  return { status, elapsedSeconds, errorMessage, deviceLabel, analyserNode, start, pause, resume, stop }
}
