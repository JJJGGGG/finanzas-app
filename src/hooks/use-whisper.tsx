import { useLanguageSetting } from '@/hooks/use-language-setting';
import { downloadFileIfNotExists, stripFilePrefix } from '@/utils/files/file-tools';
import { buildWhisperPrompt } from '@/utils/whisper/whisper-prompt';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
// @ts-ignore - Module does not export public static typescript headers
import { initWhisper, WhisperContext as RNWhisperContextType } from 'whisper.rn';

const MODEL_FILE_NAME = process.env.EXPO_PUBLIC_WHISPER_MODEL_NAME;

const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL_FILE_NAME}?download=true`;

interface WhisperContextProps {
  isReady: boolean;
  error: string | null;
  downloadProgress: number;
  transcribe: (data: string | undefined) => Promise<string>;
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

  const transcribe = async (audioData: string | undefined): Promise<string> => {
    if (!nativeContextRef.current || !isReady) {
      throw new Error('Whisper engine is not ready yet.');
    }
    try {
      // Language and prompt come from the same value so they always match.
      const { promise } = nativeContextRef.current.transcribeData(audioData, {
        language,
        prompt: buildWhisperPrompt(language),
      });
      const result = await promise;

      
      return result.result;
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
