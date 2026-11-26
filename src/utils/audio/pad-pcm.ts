const BYTES_PER_SAMPLE = 2; // pcm_16bit, mono

/** Silence added before and after each recording so Whisper doesn't drop the first word. */
export const PAD_MS = 300;

/**
 * Adds `padMs` of silence before and after mono 16-bit PCM audio.
 * Whisper tends to drop speech that starts right at 0 ms, which cuts off the first word.
 */
export function padPcm16(pcm: Uint8Array, sampleRate: number, padMs = PAD_MS): ArrayBuffer {
  const padBytes = Math.round((sampleRate * padMs) / 1000) * BYTES_PER_SAMPLE;
  // Keep the audio sample-aligned even if a trailing odd byte slipped in.
  const audioBytes = pcm.byteLength - (pcm.byteLength % BYTES_PER_SAMPLE);
  const out = new Uint8Array(padBytes + audioBytes + padBytes); // zero-filled = silence
  out.set(pcm.subarray(0, audioBytes), padBytes);
  return out.buffer;
}
