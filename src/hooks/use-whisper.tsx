import { WHISPER_MODEL_NAME as MODEL_FILE_NAME, WHISPER_MODEL_URL as MODEL_URL } from '@/config/app-config';
import { useLanguageSetting } from '@/hooks/use-language-setting';
import { downloadFileIfNotExists, stripFilePrefix } from '@/utils/files/file-tools';
import { Language } from '@/utils/settings/language-setting';
import { buildTranscribeOptions } from '@/utils/whisper/transcribe-options';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
// @ts-ignore - Module does not export public static typescript headers
import { initWhisper, WhisperContext as RNWhisperContextType } from 'whisper.rn';

export type Transcription = {
  text: string;
  language: Language;
  model: string;
  /** Time spent in Whisper, without recording. */
  ms: number;
};

interface WhisperContextProps {
  isReady: boolean;
  error: string | null;
  downloadProgress: number;
  /** Accepts 16 kHz mono 16-bit PCM, as an ArrayBuffer or base64 string. */
  transcribe: (audio: ArrayBuffer | string | undefined) => Promise<Transcription>;
}

const WhisperContext = createContext<WhisperContextProps | undefined>(undefined);

export function WhisperProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const nativeContextRef = useRef<RNWhisperContextType | null>(null);
  const { language } = useLanguageSetting();

  useEffect(() => {
    async function initializeEngine() {
      try {
        const modelFile = await downloadFileIfNotExists(MODEL_FILE_NAME, MODEL_URL, setDownloadProgress, false)

        const nativeFilePath = stripFilePrefix(modelFile.uri);
        
        const context = await initWhisper({ filePath: nativeFilePath });
        nativeContextRef.current = context;
        
        setIsReady(true);
      } catch (err: any) {
        console.error('Failed to initialize Whisper context:', err);
        setError(err?.message || 'Initialization failed.');
      }
    }

    initializeEngine();

    return () => {
      if (nativeContextRef.current) {
        nativeContextRef.current.release();
        nativeContextRef.current = null;
      }
    };
  }, []);

  const transcribe = async (audioData: ArrayBuffer | string | undefined): Promise<Transcription> => {
    if (!nativeContextRef.current || !isReady) {
      throw new Error('Whisper engine is not ready yet.');
    }
    if (!audioData) {
      throw new Error('No audio was recorded.');
    }
    try {
      const startedAt = Date.now();
      const { promise } = nativeContextRef.current.transcribeData(audioData, buildTranscribeOptions(language));
      const result = await promise;
      const ms = Date.now() - startedAt;

      if (__DEV__) {
        console.log(`[whisper] ${MODEL_FILE_NAME} ${language} ${ms} ms: ${result.result}`);
      }

      return { text: result.result, language, model: MODEL_FILE_NAME, ms };
    } catch (err) {
      console.error('Inference execution error:', err);
      throw err;
    }
  };

  return (
    <WhisperContext.Provider value={{ isReady, error, downloadProgress, transcribe }}>
      {children}
    </WhisperContext.Provider>
  );
}

export function useWhisper() {
  const context = useContext(WhisperContext);
  if (!context) throw new Error('useWhisper must be executed inside a WhisperProvider.');
  return context;
}
