/**
 * Live transcript for the Active Session — the browser's speech recognition running alongside the
 * recording, so the notepad can show what's being said (and highlight decisions, tasks and open
 * questions) while the meeting is still going.
 *
 * It is a preview, not the record: the server transcription after the meeting (diarized, corrected)
 * remains the transcript of truth. Recognition support varies by browser (Chrome/Edge yes, Firefox
 * no) and covers one language at a time, so the user can switch the live language.
 *
 * A plain external store (subscribe/getSnapshot) owned by ActiveSessionProvider, so a stream of
 * speech results never rerenders the app shell — only the views that render the transcript.
 */
import { highlightSegment, type HighlightSpan } from './highlight'

export interface LiveSegment {
  id: string
  /** Meeting time (elapsed seconds) when the phrase finished. */
  at: number
  text: string
  spans: HighlightSpan[]
}

export interface LiveTranscriptSnapshot {
  supported: boolean
  listening: boolean
  lang: string
  segments: LiveSegment[]
  interim: string
  /** Set when recognition stops for a reason the user can act on (permission, network). */
  error: string | null
}

/** Expected-language code → a speech-recognition locale. */
export const LIVE_LANG_LOCALE: Record<string, string> = { en: 'en-US', sq: 'sq-AL', de: 'de-DE', fr: 'fr-FR' }

const LANG_KEY = 'recall:live-transcript-lang'

export function loadLiveLang(expected: string[]): string {
  try {
    const saved = window.localStorage.getItem(LANG_KEY)
    if (saved && LIVE_LANG_LOCALE[saved]) return saved
  } catch {
    /* storage unavailable */
  }
  // English recognises best and drives the highlight rules; otherwise the first expected language.
  return expected.includes('en') ? 'en' : expected.find((c) => LIVE_LANG_LOCALE[c]) ?? 'en'
}

function saveLiveLang(code: string) {
  try {
    window.localStorage.setItem(LANG_KEY, code)
  } catch {
    /* storage unavailable */
  }
}

function recognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

export interface LiveTranscriptController {
  subscribe: (cb: () => void) => () => void
  getSnapshot: () => LiveTranscriptSnapshot
  start: (lang: string) => void
  stop: () => void
  setLang: (lang: string) => void
  reset: () => void
}

export function createLiveTranscript(getElapsed: () => number): LiveTranscriptController {
  const Ctor = recognitionCtor()
  const listeners = new Set<() => void>()
  let snapshot: LiveTranscriptSnapshot = { supported: Boolean(Ctor), listening: false, lang: 'en', segments: [], interim: '', error: null }
  let recognition: SpeechRecognition | null = null
  let wanted = false
  let counter = 0
  let restarts = 0

  const set = (patch: Partial<LiveTranscriptSnapshot>) => {
    snapshot = { ...snapshot, ...patch }
    listeners.forEach((cb) => cb())
  }

  const open = () => {
    if (!Ctor || !wanted) return
    const r = new Ctor()
    r.lang = LIVE_LANG_LOCALE[snapshot.lang] ?? 'en-US'
    r.continuous = true
    r.interimResults = true

    r.onresult = (event) => {
      restarts = 0
      let interim = ''
      const finals: LiveSegment[] = []
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        const text = (result[0]?.transcript ?? '').trim()
        if (!text) continue
        if (result.isFinal) {
          counter += 1
          const clean = text.charAt(0).toUpperCase() + text.slice(1)
          finals.push({ id: `live-${counter}`, at: getElapsed(), text: clean, spans: highlightSegment(clean) })
        } else {
          interim += (interim ? ' ' : '') + text
        }
      }
      set({ interim, segments: finals.length ? [...snapshot.segments, ...finals] : snapshot.segments })
    }

    r.onerror = (event) => {
      const code = event.error
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        wanted = false
        set({ error: 'Live transcript needs microphone access in this browser.', listening: false })
      } else if (code === 'network') {
        set({ error: 'Live transcript lost its connection. Retrying…' })
      } else if (code === 'language-not-supported') {
        wanted = false
        set({ error: 'This browser can’t transcribe that language live. Try English.', listening: false })
      }
      // onend follows every error; restart (or not) is decided there.
    }

    r.onend = () => {
      recognition = null
      set({ interim: '' })
      if (!wanted) {
        set({ listening: false })
        return
      }
      // Browsers end recognition after silence or a network blip; keep it alive, but back off if
      // it keeps failing immediately.
      restarts += 1
      const delay = restarts > 3 ? Math.min(8000, 500 * restarts) : 150
      setTimeout(open, delay)
    }

    recognition = r
    try {
      r.start()
      set({ listening: true, error: snapshot.error?.startsWith('Live transcript lost') ? null : snapshot.error })
    } catch {
      /* start() throws if already started; onend will retry */
    }
  }

  // Development only: feed transcript lines without a microphone, to check how highlights render
  // (window.__recallSay("Let's move the launch to September 18")).
  if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
    ;(window as unknown as { __recallSay?: (text: string) => void }).__recallSay = (text: string) => {
      counter += 1
      set({ segments: [...snapshot.segments, { id: `live-${counter}`, at: getElapsed(), text, spans: highlightSegment(text) }] })
    }
  }

  return {
    subscribe(cb) {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    getSnapshot: () => snapshot,
    start(lang) {
      if (!Ctor) return
      wanted = true
      restarts = 0
      set({ lang, error: null })
      if (!recognition) open()
    },
    stop() {
      wanted = false
      recognition?.stop()
      set({ listening: false, interim: '' })
    },
    setLang(lang) {
      if (!LIVE_LANG_LOCALE[lang] || lang === snapshot.lang) return
      saveLiveLang(lang)
      set({ lang, error: null })
      // Restart with the new language; onend reopens because `wanted` stays true.
      if (recognition) recognition.stop()
      else if (wanted) open()
    },
    reset() {
      wanted = false
      recognition?.abort()
      recognition = null
      counter = 0
      set({ segments: [], interim: '', listening: false, error: null })
    },
  }
}
