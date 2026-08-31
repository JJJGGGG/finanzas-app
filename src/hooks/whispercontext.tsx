import { File, Paths } from 'expo-file-system';
import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
// @ts-ignore - Module does not export public static typescript headers
import { initWhisper, WhisperContext as RNWhisperContextType } from 'whisper.rn';

const MODEL_FILE_NAME = 'ggml-base-q5_1.bin';

const MODEL_URL = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL_FILE_NAME}?download=true`;
const MIN_FILE_SIZE_BYTES = 70 * 1024 * 1024;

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

  useEffect(() => {
    async function initializeEngine() {
      try {
        const modelFile = new File(Paths.document, MODEL_FILE_NAME);
        
        if (modelFile.exists) {
          console.log(`Checking existing model file size: ${modelFile.size} bytes`);
          
          if (modelFile.size < MIN_FILE_SIZE_BYTES) {
            console.warn('Existing file is too small (corrupted/HTML page). Wiping file to re-download...');
            const text = await modelFile.text();
            console.log(text.slice(undefined, 100))
            modelFile.delete();
          }
        }

        if (!modelFile.exists) {
          console.log('Downloading Whisper Multilingual model via modern Class API...');

          await File.downloadFileAsync(MODEL_URL, modelFile, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'application/octet-stream',
            },
            onProgress: (progressEvent) => {
              if (progressEvent.totalBytes > 0) {
                const progress = (progressEvent.bytesWritten / progressEvent.totalBytes) * 100;
                setDownloadProgress(Math.round(progress));
              }
            }
          });
          console.log('Model download completed.');
        } else {
          setDownloadProgress(100);
        }

        console.log('Initializing native whisper context...');
        const nativeFilePath = modelFile.uri.startsWith('file://') 
          ? modelFile.uri.replace('file://', '') 
          : modelFile.uri;

          console.log(nativeFilePath)
          console.log(modelFile.size)
        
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
      const { promise } = nativeContextRef.current.transcribeData(audioData, {
        language: 'es',
      });
      const result = await promise;
      console.log(result)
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
