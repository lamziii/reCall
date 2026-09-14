import { expect, it } from 'vitest'
import { validateAudio, MAX_INLINE_AUDIO_BYTES, MAX_STORED_AUDIO_BYTES } from '../../../firebase/functions/src/transcription/validate-audio'

it('accepts codec parameters but rejects MIME prefix spoofing', () => {
  expect(validateAudio({ byteLength: 100, mimeType: 'Audio/WebM;codecs=opus' })).toBeNull()
  expect(validateAudio({ byteLength: 100, mimeType: 'audio/webm-malicious' })).toBeTruthy()
})
it('rejects empty or invalid byte counts including Storage input', () => {
  for (const byteLength of [0, -1, NaN, Infinity, 1.5]) {
    expect(validateAudio({ byteLength, mimeType: 'audio/webm', fromStorage: true })).toBeTruthy()
  }
})
it('bounds Storage audio while allowing recordings above the inline cap', () => {
  const audio = { byteLength: MAX_INLINE_AUDIO_BYTES + 1, mimeType: 'audio/mp4' }
  expect(validateAudio(audio)).toBeTruthy()
  expect(validateAudio({ ...audio, fromStorage: true })).toBeNull()
  expect(validateAudio({ ...audio, byteLength: MAX_STORED_AUDIO_BYTES + 1, fromStorage: true })).toBeTruthy()
})
