// Chunked transcription, for the benchmark only (`--mode chunked`). The app tried it on
// 2026-11-26 and dropped it: with ggml-small, Spanish WER went from 0.203 (one pass after
// release) to 0.473 with 3 s chunks and 0.685 with 2 s chunks. Words were cut at the edges and
// Whisper invented text on short tails. Kept here so it can be revisited (docs/benchmarks/whisper-benchmark.md).

const BYTES_PER_SAMPLE = 2; // pcm_16bit, mono

/** Splits mono 16-bit PCM into chunks of `chunkMs`; the last chunk is the shorter remainder. */
export function splitPcm(pcm: Uint8Array, chunkMs: number, sampleRate: number): Uint8Array[] {
  const chunkBytes = Math.round((sampleRate * chunkMs) / 1000) * BYTES_PER_SAMPLE;
  if (chunkBytes <= 0) throw new Error(`chunkMs must be positive, got ${chunkMs}.`);
  // Drop a trailing odd byte; it isn't a whole sample.
  const usable = pcm.byteLength - (pcm.byteLength % BYTES_PER_SAMPLE);
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < usable; offset += chunkBytes) {
    chunks.push(pcm.slice(offset, Math.min(offset + chunkBytes, usable)));
  }
  return chunks;
}

/** Whisper's markers for a chunk with no speech, such as `[BLANK_AUDIO]` or `[AUDIO_EN_BLANCO]`. */
const BLANK_MARKER = /^\s*[[(][^\])]*[\])]\s*$/;

/** Joins the transcripts of consecutive chunks into one text, skipping chunks with no speech. */
export function joinChunkTexts(texts: string[]): string {
  return texts
    .map((text) => text.trim())
    .filter((text) => text && !BLANK_MARKER.test(text))
    .join(' ');
}
