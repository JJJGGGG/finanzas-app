// App configuration. Environment-dependent values come from `.env` (EXPO_PUBLIC_* vars are inlined
// into the bundle at build time, so never put a real secret there); fixed settings are defined here.

/** SQLite database file name. Set with `EXPO_PUBLIC_DB_NAME`. */
export const DB_NAME = process.env.EXPO_PUBLIC_DB_NAME || 'voice_ai.db';

/**
 * Dev builds only. Records clips for the Whisper benchmark (`docs/benchmarks/whisper-benchmark.md`):
 * the agent is skipped after transcription, and each recording + transcript is saved to disk.
 * Set with `EXPO_PUBLIC_WHISPER_BENCHMARK_RECORDING=true`. Read it through
 * `isWhisperBenchmarkRecording()`, never directly.
 */
export const WHISPER_BENCHMARK_RECORDING = process.env.EXPO_PUBLIC_WHISPER_BENCHMARK_RECORDING === 'true';

export function isWhisperBenchmarkRecording(): boolean {
  return __DEV__ && WHISPER_BENCHMARK_RECORDING;
}

/**
 * Dev builds only. Logs the tool definitions sent on each agent call.
 * Set with `EXPO_PUBLIC_LOG_AGENT_TOOLS=true`. Read it through `isLoggingAgentTools()`.
 */
export const LOG_AGENT_TOOLS = process.env.EXPO_PUBLIC_LOG_AGENT_TOOLS === 'true';

export function isLoggingAgentTools(): boolean {
  return __DEV__ && LOG_AGENT_TOOLS;
}

/**
 * Dev builds only. Logs the full formatted prompt (chat template + tools) of each agent call.
 * Set with `EXPO_PUBLIC_LOG_AGENT_PROMPT=true`. Read it through `isLoggingAgentPrompt()`.
 */
export const LOG_AGENT_PROMPT = process.env.EXPO_PUBLIC_LOG_AGENT_PROMPT === 'true';

export function isLoggingAgentPrompt(): boolean {
  return __DEV__ && LOG_AGENT_PROMPT;
}

/** Downloads a ggml Whisper model from the official whisper.cpp Hugging Face repo. */
export function whisperModelUrl(fileName: string): string {
  return `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${fileName}?download=true`;
}

/** Whisper model the app uses for transcription. */
// Chosen 2026-11-26: the only benchmarked model fast enough on the phone (docs/benchmarks/whisper-benchmark.md).
export const WHISPER_MODEL_NAME = 'ggml-small.bin';
export const WHISPER_MODEL_URL = whisperModelUrl(WHISPER_MODEL_NAME);

/** Downloads a Qwen2.5 1.5B Instruct GGUF from the official Qwen Hugging Face repo. */
export function qwenModelUrl(fileName: string): string {
  return `https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/${fileName}?download=true`;
}

/** LLM the agent runs (llama.rn). Evals must use the same file (see `evals/README.md`). */
export const QWEN_MODEL_NAME = 'qwen2.5-1.5b-instruct-q4_k_m.gguf';
export const QWEN_MODEL_URL = qwenModelUrl(QWEN_MODEL_NAME);
