import { joinChunkTexts, splitPcm } from './chunks';

// 1000 Hz → 1 ms = 1 sample = 2 bytes, so a 2 ms chunk is 4 bytes.
const RATE = 1000;
const bytes = (...values: number[]) => new Uint8Array(values);

describe('splitPcm', () => {
  it('cuts full chunks and a shorter tail', () => {
    expect(splitPcm(bytes(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), 2, RATE)).toEqual([
      bytes(1, 2, 3, 4),
      bytes(5, 6, 7, 8),
      bytes(9, 10),
    ]);
  });

  it('drops a trailing odd byte', () => {
    expect(splitPcm(bytes(1, 2, 3, 4, 5), 2, RATE)).toEqual([bytes(1, 2, 3, 4)]);
  });

  it('returns no chunks for empty audio', () => {
    expect(splitPcm(bytes(), 2, RATE)).toEqual([]);
  });

  it('rejects a chunk length of zero', () => {
    expect(() => splitPcm(bytes(1, 2), 0, RATE)).toThrow();
  });
});

describe('joinChunkTexts', () => {
  it('joins trimmed texts and skips blank-audio markers', () => {
    expect(joinChunkTexts([' Registra un gasto', '[AUDIO_EN_BLANCO]', ' por mil pesos. ', '', '[BLANK_AUDIO]'])).toBe(
      'Registra un gasto por mil pesos.',
    );
  });

  it('keeps text that only contains brackets inside', () => {
    expect(joinChunkTexts(['gasto [en] comida'])).toBe('gasto [en] comida');
  });
});
