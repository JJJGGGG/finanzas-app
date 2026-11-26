import { padPcm16 } from './pad-pcm';

describe('padPcm16', () => {
  it('adds 300 ms of silence on each side at 16 kHz', () => {
    const pcm = new Uint8Array([1, 2, 3, 4]);
    const out = new Uint8Array(padPcm16(pcm, 16000));
    const pad = 16000 * 0.3 * 2;

    expect(out.byteLength).toBe(pad + 4 + pad);
    expect(out.subarray(0, pad).every((b) => b === 0)).toBe(true);
    expect(Array.from(out.subarray(pad, pad + 4))).toEqual([1, 2, 3, 4]);
    expect(out.subarray(pad + 4).every((b) => b === 0)).toBe(true);
  });

  it('honours a custom padding length', () => {
    expect(padPcm16(new Uint8Array(2), 16000, 100).byteLength).toBe(3200 + 2 + 3200);
  });

  it('drops a trailing odd byte so samples stay aligned', () => {
    expect(padPcm16(new Uint8Array(3), 16000, 0).byteLength).toBe(2);
  });
});
