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
    // Beam search with deterministic decoding: slower than greedy but more accurate.
    beamSize: 5,
    temperature: 0,
  };
}
