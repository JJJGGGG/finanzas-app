import type { Transcription } from '@/hooks/use-whisper';

export type VoicePhase = 'transcribing' | 'processing';

export type VoiceInputDeps = {
  transcribe: (audio: ArrayBuffer | undefined) => Promise<Transcription>;
  askAgent: (text: string) => Promise<unknown>;
  /** Stores the clip for the Whisper benchmark. Only called in benchmark recording mode. */
  saveClip: (audio: ArrayBuffer, transcription: Transcription) => void;
  /** `isWhisperBenchmarkRecording()`: skip the agent and save the clip instead. */
  benchmarkRecording: boolean;
  onPhase: (phase: VoicePhase) => void;
};

/**
 * What happens after the record button is released: transcribe, then either hand the text to
 * the agent (normal use) or save the clip for the Whisper benchmark without running the agent,
 * which would add ~25 s per phrase. Errors propagate so the screen can show them.
 */
export async function handleVoiceInput(audio: ArrayBuffer | undefined, deps: VoiceInputDeps): Promise<Transcription> {
  deps.onPhase('transcribing');
  const transcription = await deps.transcribe(audio);

  if (deps.benchmarkRecording) {
    if (!audio) throw new Error('No audio was recorded.');
    deps.saveClip(audio, transcription);
    return transcription;
  }

  deps.onPhase('processing');
  await deps.askAgent(transcription.text);
  return transcription;
}
