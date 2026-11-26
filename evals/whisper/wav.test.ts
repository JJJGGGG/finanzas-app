import { durationMs, pcmToWav, stripPadding, wavToPcm } from './wav';

describe('wav helpers', () => {
  const pcm = new Uint8Array([1, 0, 2, 0, 3, 0, 4, 0]);

  it('round-trips PCM through a WAV header', () => {
    const wav = pcmToWav(pcm);
    expect(wav.byteLength).toBe(44 + pcm.byteLength);
    expect(Array.from(wavToPcm(wav))).toEqual(Array.from(pcm));
  });

  it('rejects other sample rates', () => {
    expect(() => wavToPcm(pcmToWav(pcm, 44100))).toThrow('16 kHz mono');
  });

  it('strips the same padding from both sides', () => {
    const padded = new Uint8Array(3200 + 4 + 3200); // 100 ms each side at 16 kHz
    padded.set([9, 9, 8, 8], 3200);
    expect(Array.from(stripPadding(padded, 100))).toEqual([9, 9, 8, 8]);
  });

  it('measures duration', () => {
    expect(durationMs(new Uint8Array(32000))).toBe(1000);
  });
});
