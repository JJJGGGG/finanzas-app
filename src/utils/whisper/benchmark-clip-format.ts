import { Language } from '@/utils/settings/language-setting';

/**
 * Format of the clips saved in Whisper benchmark recording mode (`docs/benchmarks/whisper-benchmark.md`).
 * Shared by the app (`benchmark-clips.ts`) and the desktop importer (`evals/whisper/add-clips.ts`),
 * so it must not import native modules.
 *
 * Each clip is `<id>.pcm` (16 kHz mono int16, padded exactly as Whisper got it) plus `<id>.json`.
 */
export type BenchmarkClipMeta = {
  language: Language;
  /** What Whisper heard on the phone; becomes the suggested reference on import. */
  transcript: string;
  model: string;
  /** Transcription time on the phone. */
  transcribeMs: number;
  /** Silence added on each side of the audio, stripped on import. */
  padMs: number;
};

/** Folder under the app's document directory (`files/` on Android). */
export const BENCHMARK_CLIPS_DIR = 'whisper-clips';

/** A transcription as the app's speech-to-text returns it. */
type Transcription = { text: string; language: Language; model: string; ms: number };

/** The metadata saved next to a clip; `padMs` is the silence the recorder added. */
export function toBenchmarkClipMeta({ text, language, model, ms }: Transcription, padMs: number): BenchmarkClipMeta {
  return { language, transcript: text, model, transcribeMs: ms, padMs };
}
