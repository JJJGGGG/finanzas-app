import { buildTranscribeOptions } from './transcribe-options';
import { createWhisperSpeechToText } from './whisper-speech-to-text';

const audio = new ArrayBuffer(8);

function fakeWhisper(result: Promise<{ result: string }>) {
  return { transcribeData: jest.fn(() => ({ promise: result })) };
}

describe('createWhisperSpeechToText', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => jest.restoreAllMocks());

  it('transcribes with the options for the given language and times the call', async () => {
    const whisper = fakeWhisper(Promise.resolve({ result: 'Gasté mil pesos' }));
    const times = [1000, 2200];

    const transcription = await createWhisperSpeechToText(whisper, () => times.shift()!).transcribe(audio, 'en');

    expect(whisper.transcribeData).toHaveBeenCalledWith(audio, buildTranscribeOptions('en'));
    expect(transcription).toEqual({ text: 'Gasté mil pesos', language: 'en', model: 'ggml-small.bin', ms: 1200 });
  });

  it('propagates a transcription error', async () => {
    const whisper = fakeWhisper(Promise.reject(new Error('boom')));

    await expect(createWhisperSpeechToText(whisper).transcribe(audio, 'es')).rejects.toThrow('boom');
  });
});
