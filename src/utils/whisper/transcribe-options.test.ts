import { buildTranscribeOptions } from './transcribe-options';
import { buildWhisperPrompt } from './whisper-prompt';

describe('buildTranscribeOptions', () => {
  it('keeps language and prompt together', () => {
    const options = buildTranscribeOptions('en');
    expect(options.language).toBe('en');
    expect(options.prompt).toBe(buildWhisperPrompt('en'));
  });

  it('leaves maxThreads out, so whisper.rn uses its default', () => {
    expect(buildTranscribeOptions('es')).not.toHaveProperty('maxThreads');
  });
});
