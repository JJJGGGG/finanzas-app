import { useRecordMovement } from '@/features/movements';
import { useMicrophoneRecording } from '@/utils/audio/use-microphone-recording';
import { useState } from 'react';
import { type AgentModelsStatus, useAgentState } from './agent-context';
import {
  type AgentPhase,
  discardedDraft,
  type Draft,
  draftFailure,
  type DraftResult,
  type DraftValues,
  isDraftOpen,
  type Message,
  nextDraft,
  reopenedDraft,
  savedDraft,
  savingDraft,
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
    setDraft(savingDraft);
    try {
      // Resolves after the movement list is refetched
      const movement = await recordMovement.mutateAsync(values);
      setDraft((d) => savedDraft(d, movement));
      return { ok: true };
    } catch (err) {
      setDraft(reopenedDraft);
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
    discardDraft: () => setDraft(discardedDraft),
  };
}

/** Display-only transcript: nothing here is sent back to the model. */
function useChatTranscript() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [partialAnswer, setPartialAnswer] = useState('');

  return {
    messages,
    partialAnswer,
    addMessage: (message: Message) => setMessages((prev) => [...prev, message]),
    setPartialAnswer,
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

/** The mic button: starting clears a shown error; recorder failures go to the busy phase's error. */
function useListening(
  onRecorded: (audio: ArrayBuffer) => Promise<void>,
  busy: ReturnType<typeof useBusyPhase>,
) {
  const [startRecording, stopRecording, isRecording] = useMicrophoneRecording(onRecorded);

  return {
    isRecording,
    startListening: () => {
      busy.dismissError();
      startRecording().catch(busy.fail);
    },
    stopListening: () => {
      stopRecording().catch(busy.fail);
    },
  };
}

/**
 * The voice agent screen's state: record, transcribe, let the agent stage a draft, and save it
 * only when the user confirms.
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

  async function onRecorded(audio: ArrayBuffer) {
    busy.setBusyPhase('transcribing');
    try {
      await interpret(audio);
      busy.setBusyPhase('idle');
    } catch (err) {
      busy.fail(err);
    }
  }

  const { isRecording, startListening, stopListening } = useListening(onRecorded, busy);
  const phase: AgentPhase = isRecording ? 'listening' : busy.busyPhase;

  return {
    ...chat,
    ...drafts,
    phase,
    error: busy.error,
    dismissError: busy.dismissError,
    startListening,
    stopListening,
  };
}
