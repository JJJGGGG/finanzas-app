export { };

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      EXPO_PUBLIC_DB_NAME: string;
      EXPO_PUBLIC_WHISPER_MODEL_NAME: string;
      EXPO_PUBLIC_QWEN_MODEL_URL: string;
      EXPO_PUBLIC_QWEN_MODEL_NAME: string;
    }
  }
}