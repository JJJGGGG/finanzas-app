import { normalizeWords, wordErrorRate } from './wer';

describe('normalizeWords', () => {
  it('lowercases and strips punctuation', () => {
    expect(normalizeWords('Registra un gasto, por $4.500.')).toEqual(['registra', 'un', 'gasto', 'por', '4', '500']);
  });

  it('keeps accents unless folding is on', () => {
    expect(normalizeWords('Más café')).toEqual(['más', 'café']);
    expect(normalizeWords('Más café', { foldAccents: true })).toEqual(['mas', 'cafe']);
  });
});

describe('wordErrorRate', () => {
  it('is 0 for identical text, ignoring case and punctuation', () => {
    expect(wordErrorRate('Registra un gasto.', 'registra un gasto')).toBe(0);
  });

  it('counts substitutions, insertions and deletions (the plan example)', () => {
    const ref = 'registra un gasto por cuatro mil quinientos pesos';
    const hyp = 'regis tra un pato por cuatro mil momentos peros';
    // "registra" → "regis" + inserted "tra", "gasto" → "pato", "quinientos" → "momentos", "pesos" → "peros".
    expect(wordErrorRate(ref, hyp)).toBeCloseTo(5 / 8);
  });

  it('is 1 when the hypothesis is empty', () => {
    expect(wordErrorRate('un gasto', '')).toBe(1);
  });

  it('handles an empty reference', () => {
    expect(wordErrorRate('', '')).toBe(0);
    expect(wordErrorRate('', 'hola')).toBe(1);
  });

  it('can ignore missing accents', () => {
    expect(wordErrorRate('más café', 'mas cafe')).toBe(1);
    expect(wordErrorRate('más café', 'mas cafe', { foldAccents: true })).toBe(0);
  });
});
