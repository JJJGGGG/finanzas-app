export { };

// Types for vars read from `.env` (EXPO_PUBLIC_* vars are inlined into the app bundle,
// so never put a real secret behind that prefix). Fixed settings live in src/config/app-config.ts.
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      /** SQLite database file name (defaults to `voice_ai.db`). */
      EXPO_PUBLIC_DB_NAME?: string;
      /** `'true'` turns on Whisper benchmark recording in dev builds. */
      EXPO_PUBLIC_WHISPER_BENCHMARK_RECORDING?: string;
    }
  }
}
