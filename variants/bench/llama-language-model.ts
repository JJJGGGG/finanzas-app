import type * as Real from '@/utils/llama/llama-language-model';
import type { NativeCompletionResult } from 'llama.rn';

/** Found by the release-bundle check (`npm run check:release`): it must never be in a normal build. */
export const BUILD_VARIANT_MARKER = '__BUILD_VARIANT_BENCH__';

// Only shown after the transcription tap saved the clip: a failed save stops the run before this.
const REPLY = 'Bench build: clip saved, agent skipped.';

/**
 * Bench: skips the LLM, so a recording never stages a draft that would lock the next one.
 * runAgent reads only `text` and `tool_calls`; with no tool calls it ends the run with this reply.
 */
export const createLlamaLanguageModel: typeof Real.createLlamaLanguageModel = () => ({
  ask: async () => ({ text: REPLY }) as NativeCompletionResult,
});
