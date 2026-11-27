import { Language } from '@/utils/settings/language-setting';
import { buildWhisperPrompt } from './whisper-prompt';

/**
 * Decoding options for every Whisper call (the app and the dev benchmark), so a benchmark
 * result always reflects what the app does. Language and prompt come from the same value.
 */
export function buildTranscribeOptions(language: Language) {
  return {
    language,
    prompt: buildWhisperPrompt(language),
    translate: false,
    // Beam search with deterministic decoding: slower than greedy but more accurate. Beam 1 was
    // measured on 2026-11-26: within noise on accuracy, only 2–8% faster (docs/benchmarks/whisper-benchmark.md).
    beamSize: 5,
    temperature: 0,
    // No maxThreads: whisper.rn's default (4 on 8-core phones). 2 threads timed the same on the
    // phone on 2026-11-26 (ggml-small, ~14 s either way).
  };
}
