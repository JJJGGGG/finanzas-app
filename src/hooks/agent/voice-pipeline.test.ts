import type { Transcription } from '@/hooks/use-whisper';
import { handleVoiceInput, VoiceInputDeps } from './voice-pipeline';

const transcription: Transcription = { text: 'Gasté mil pesos', language: 'es', model: 'ggml-small.bin', ms: 1200 };

function makeDeps(overrides: Partial<VoiceInputDeps> = {}) {
  const deps = {
    transcribe: jest.fn(async () => transcription),
    askAgent: jest.fn(async () => 'ok'),
    saveClip: jest.fn(),
    benchmarkRecording: false,
    onPhase: jest.fn(),
  };
  return Object.assign(deps, overrides);
}

describe('handleVoiceInput', () => {
  const audio = new ArrayBuffer(8);

  it('sends the transcript to the agent in normal use', async () => {
    const deps = makeDeps();

    await expect(handleVoiceInput(audio, deps)).resolves.toEqual(transcription);

    expect(deps.transcribe).toHaveBeenCalledWith(audio);
    expect(deps.askAgent).toHaveBeenCalledWith('Gasté mil pesos');
    expect(deps.saveClip).not.toHaveBeenCalled();
    expect(deps.onPhase.mock.calls).toEqual([['transcribing'], ['processing']]);
  });

  it('saves the clip and skips the agent in benchmark recording mode', async () => {
    const deps = makeDeps({ benchmarkRecording: true });

    await expect(handleVoiceInput(audio, deps)).resolves.toEqual(transcription);

    expect(deps.saveClip).toHaveBeenCalledWith(audio, transcription);
    expect(deps.askAgent).not.toHaveBeenCalled();
    expect(deps.onPhase.mock.calls).toEqual([['transcribing']]);
  });

  it('propagates a transcription error without calling the agent or saving', async () => {
    const deps = makeDeps({ transcribe: jest.fn(async () => Promise.reject(new Error('boom'))) });

    await expect(handleVoiceInput(audio, deps)).rejects.toThrow('boom');
    expect(deps.askAgent).not.toHaveBeenCalled();
    expect(deps.saveClip).not.toHaveBeenCalled();
  });

  it('propagates a save error in benchmark recording mode', async () => {
    const deps = makeDeps({
      benchmarkRecording: true,
      saveClip: jest.fn(() => {
        throw new Error('disk full');
      }),
    });

    await expect(handleVoiceInput(audio, deps)).rejects.toThrow('disk full');
    expect(deps.askAgent).not.toHaveBeenCalled();
  });
});
