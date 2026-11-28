import { isWhisperBenchmarkRecording } from '@/config/app-config';
import { useRecordMovement } from '@/features/movements';
import { useMicrophoneRecording } from '@/utils/audio/use-microphone-recording';
import { useState } from 'react';
import { type AgentModelsStatus, useAgentState } from './agent-context';
import {
  type AgentPhase,
  type Draft,
  draftFailure,
  type DraftResult,
  type DraftValues,
  isDraftOpen,
  type Message,
  nextDraft,
} from './model';
import type { AgentService } from './service';

/** Download and load state of Whisper and the LLM, for the setup screen. */
export function useAgentModels(): AgentModelsStatus {
  return useAgentState().models;
}

function requireService(service: AgentService | null): AgentService {
  if (!service) throw new Error('Agent engine is not ready.');
  return service;
}

/** The draft in the ConfirmationCard. Only confirmDraft saves, through the movements feature. */
function useDraft() {
  const recordMovement = useRecordMovement();
  const [draft, setDraft] = useState<Draft | null>(null);

  async function confirmDraft(values: DraftValues): Promise<DraftResult> {
    setDraft((d) => d && { ...d, status: 'saving' });
    try {
      // Resolves after the movement list is refetched
      const movement = await recordMovement.mutateAsync(values);
      setDraft((d) => d && { ...d, status: 'saved', values: movement });
      return { ok: true };
    } catch (err) {
      setDraft((d) => d && { ...d, status: 'review' });
      const failure = draftFailure(err);
      if (failure.reason === 'saveFailed') console.error('Failed to save the draft:', err);
      return failure;
    }
  }

  return {
    draft,
    draftOpen: isDraftOpen(draft),
    stageDraft: (values: DraftValues) => setDraft((d) => nextDraft(d, values)),
    confirmDraft,
    discardDraft: () => setDraft((d) => d && { ...d, status: 'discarded' }),
  };
}

/** Display-only transcript: nothing here is sent back to the model. */
function useChatTranscript() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [partialAnswer, setPartialAnswer] = useState('');
  // Dev-only: transcripts shown instead of the chat while recording benchmark clips.
  const [benchmarkTranscripts, setBenchmarkTranscripts] = useState<string[]>([]);

  return {
    messages,
    partialAnswer,
    benchmarkTranscripts,
    addMessage: (message: Message) => setMessages((prev) => [...prev, message]),
    setPartialAnswer,
    addBenchmarkTranscript: (text: string) => setBenchmarkTranscripts((prev) => [...prev, text]),
  };
}

type BusyPhase = Exclude<AgentPhase, 'listening'>;

function useBusyPhase() {
  const [busyPhase, setBusyPhase] = useState<BusyPhase>('idle');
  const [error, setError] = useState<unknown>(null);

  return {
    busyPhase,
    error: busyPhase === 'error' ? error : null,
    setBusyPhase,
    fail: (err: unknown) => {
      console.error(err);
      setError(err);
      setBusyPhase('error');
    },
    dismissError: () => {
      setError(null);
      setBusyPhase('idle');
    },
  };
}

/**
 * The voice agent screen's state: record, transcribe, let the agent stage a draft, and save it
 * only when the user confirms. In benchmark recording mode, clips are saved and the agent skipped.
 */
export function useVoiceAgent() {
  const { service } = useAgentState();
  const drafts = useDraft();
  const chat = useChatTranscript();
  const busy = useBusyPhase();

  async function interpret(audio: ArrayBuffer) {
    const result = await requireService(service)
      .interpret(audio, {
        onTranscript: (text) => {
          chat.addMessage({ role: 'user', content: text });
          busy.setBusyPhase('processing');
        },
        onToken: (token) => chat.setPartialAnswer(token.content || ''),
      })
      .finally(() => chat.setPartialAnswer(''));
    if (result.draft) drafts.stageDraft(result.draft);
    chat.addMessage({ role: 'assistant', content: result.reply });
  }

  async function recordBenchmarkClip(audio: ArrayBuffer) {
    const { text } = await requireService(service).recordBenchmarkClip(audio);
    chat.addBenchmarkTranscript(text);
  }

  async function onRecorded(audio: ArrayBuffer) {
    busy.setBusyPhase('transcribing');
    try {
      await (isWhisperBenchmarkRecording() ? recordBenchmarkClip(audio) : interpret(audio));
      busy.setBusyPhase('idle');
    } catch (err) {
      busy.fail(err);
    }
  }

  const [startRecording, stopRecording, isRecording] = useMicrophoneRecording(onRecorded);
  const phase: AgentPhase = isRecording ? 'listening' : busy.busyPhase;

  return {
    ...chat,
    ...drafts,
    phase,
    error: busy.error,
    dismissError: busy.dismissError,
    /** Pressing the button clears a shown error and starts recording. */
    startListening: () => {
      busy.dismissError();
      startRecording().catch(busy.fail);
    },
    stopListening: () => {
      stopRecording().catch(busy.fail);
    },
  };
}
