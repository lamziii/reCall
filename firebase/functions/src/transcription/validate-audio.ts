// Validate both request bodies and Storage metadata before loading audio or calling a provider.
const MB = 1024 * 1024;
const configuredInlineLimit = Number(process.env.MAX_AUDIO_BYTES);
export const MAX_INLINE_AUDIO_BYTES = Number.isSafeInteger(configuredInlineLimit) && configuredInlineLimit > 0
  ? Math.min(configuredInlineLimit, 30 * MB) : 30 * MB;
// The function has 1 GiB for downloaded audio, decoding and provider chunks together.
export const MAX_STORED_AUDIO_BYTES = 256 * MB;
const ALLOWED_MIME_TYPES = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/m4a", "audio/aac", "audio/flac"];

export interface AudioValidationInput {
  byteLength: number;
  mimeType: string;
  durationSeconds?: number;
  /** Storage permits larger recordings, but still has a finite memory budget. */
  fromStorage?: boolean;
}

/** Returns a user-safe error message, or null when the audio is acceptable. */
export function validateAudio({ byteLength, mimeType, fromStorage }: AudioValidationInput): string | null {
  if (!Number.isSafeInteger(byteLength) || byteLength <= 0) return "Request body must be the audio bytes.";
  const limit = fromStorage ? MAX_STORED_AUDIO_BYTES : MAX_INLINE_AUDIO_BYTES;
  if (byteLength > limit) return `Recording is too large — keep it under ${Math.round(limit / MB)}MB.`;
  const mime = (mimeType || "").toLowerCase().split(";")[0].trim();
  if (!ALLOWED_MIME_TYPES.includes(mime)) return "Unsupported audio type. Use webm, ogg, mp4/m4a, mp3, wav, or flac.";
  return null;
}
