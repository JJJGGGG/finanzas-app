// App configuration that isn't secret. `.env` is only for secrets; put plain settings here.

/** SQLite database file name. */
export const DB_NAME = 'voice_ai.db';

/** Downloads a ggml Whisper model from the official whisper.cpp Hugging Face repo. */
export function whisperModelUrl(fileName: string): string {
  return `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${fileName}?download=true`;
}

/** Whisper model the app uses for transcription. */
export const WHISPER_MODEL_NAME = 'ggml-small.bin';
export const WHISPER_MODEL_URL = whisperModelUrl(WHISPER_MODEL_NAME);

/** Candidates compared by the dev-only Whisper benchmark (`src/app/whisper-bench.tsx`). */
export const WHISPER_BENCH_MODELS = [
  'ggml-small.bin',
  'ggml-medium-q5_0.bin',
  'ggml-large-v3-turbo-q5_0.bin',
] as const;

/** Target from the plan: transcript visible at most this long after the button is released. */
export const TRANSCRIPT_TARGET_MS = 5000;

/** LLM the agent runs (llama.rn). Evals must use the same file (see `evals/README.md`). */
export const QWEN_MODEL_NAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf';
export const QWEN_MODEL_URL = `https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/${QWEN_MODEL_NAME}?download=true`;
