import { PAD_MS } from '@/utils/audio/pad-pcm';
import { getTodayDate } from '@/utils/dates/date-tools';
import { createLlamaLanguageModel } from '@/utils/llama/llama-language-model';
import { loadLlamaModel } from '@/utils/llama/load-llama-model';
import { getLanguageSetting } from '@/utils/settings/language-setting';
import { toBenchmarkClipMeta } from '@/utils/whisper/benchmark-clip-format';
import { saveBenchmarkClip } from '@/utils/whisper/benchmark-clips';
import { loadWhisperModel } from '@/utils/whisper/load-whisper-model';
import { createWhisperSpeechToText } from '@/utils/whisper/whisper-speech-to-text';
import { type ReactNode, useEffect, useState } from 'react';
import { AgentContext, type AgentModelsStatus, type ModelStatus } from './agent-context';
import { createAgentService, type LanguageModel, type SpeechToText, type Transcription } from './service';

/** A loaded native model: the adapter the service uses, and how to free the native context. */
export type LoadedModel<T> = { engine: T; release: () => void };

/** Loads a native model once on mount and releases it on unmount. `load` must be a stable function. */
export function useNativeModel<T>(load: (onProgress: (progress: number) => void) => Promise<LoadedModel<T>>) {
  const [loaded, setLoaded] = useState<LoadedModel<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState(0);

  useEffect(() => {
    let model: LoadedModel<T> | null = null;
    let unmounted = false;
    load(setDownloadProgress)
      .then((m) => {
        model = m;
        if (unmounted) m.release();
        else setLoaded(m);
      })
      .catch((err) => {
        console.error('Failed to load a model:', err);
        setError(err?.message || 'Initialization failed.');
      });
    return () => {
      unmounted = true;
      model?.release();
    };
  }, [load]);

  const status: ModelStatus = { isReady: loaded !== null, error, downloadProgress };
  return { engine: loaded?.engine ?? null, status };
}

// Each loader builds the adapter right after loading, so there is exactly one adapter per
// native context (the llama adapter's one-call-at-a-time guard depends on it).
async function loadSpeechToText(onProgress: (progress: number) => void): Promise<LoadedModel<SpeechToText>> {
  const context = await loadWhisperModel(onProgress);
  return { engine: createWhisperSpeechToText(context), release: () => context.release() };
}

async function loadLanguageModel(onProgress: (progress: number) => void): Promise<LoadedModel<LanguageModel>> {
  const context = await loadLlamaModel(onProgress);
  return { engine: createLlamaLanguageModel(context), release: () => context.release() };
}

function saveClip(audio: ArrayBuffer, transcription: Transcription) {
  saveBenchmarkClip(audio, toBenchmarkClipMeta(transcription, PAD_MS));
}

type AgentServiceProviderProps = {
  speechToText: SpeechToText | null;
  languageModel: LanguageModel | null;
  models: AgentModelsStatus;
  children: ReactNode;
};

/** Builds the agent service once both engines exist. Tests pass fake engines here. */
export function AgentServiceProvider({ speechToText, languageModel, models, children }: AgentServiceProviderProps) {
  const service =
    speechToText && languageModel
      ? createAgentService({ speechToText, languageModel, saveBenchmarkClip: saveClip, today: getTodayDate, language: getLanguageSetting })
      : null;
  return <AgentContext.Provider value={{ models, service }}>{children}</AgentContext.Provider>;
}

/** Downloads and loads Whisper and the LLM on app start, and releases them on unmount. */
export function AgentProvider({ children }: { children: ReactNode }) {
  const speech = useNativeModel(loadSpeechToText);
  const language = useNativeModel(loadLanguageModel);
  return (
    <AgentServiceProvider
      speechToText={speech.engine}
      languageModel={language.engine}
      models={{ speech: speech.status, language: language.status }}>
      {children}
    </AgentServiceProvider>
  );
}
