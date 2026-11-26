export { };

// Types for secrets read from `.env` (EXPO_PUBLIC_* vars are inlined into the app bundle,
// so never put a real secret behind that prefix). Plain config lives in src/config/app-config.ts.
declare global {
  namespace NodeJS {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface ProcessEnv {}
  }
}
