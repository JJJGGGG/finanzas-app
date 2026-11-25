describe('buildWhisperPrompt', () => {
  afterEach(() => {
    jest.resetModules();
    jest.dontMock('./whisper-entities');
  });

  it('builds a Spanish prompt with the example sentence and every entity', () => {
    const { buildWhisperPrompt } = require('./whisper-prompt');
    const { ENTITIES } = require('./whisper-entities');
    const prompt: string = buildWhisperPrompt('es');

    expect(prompt.startsWith('Registra un gasto de cuatro mil quinientos pesos en comida.')).toBe(true);
    for (const entity of ENTITIES) expect(prompt).toContain(entity);
    expect(prompt.endsWith('.')).toBe(true);
  });

  it('builds an English prompt', () => {
    const { buildWhisperPrompt } = require('./whisper-prompt');
    expect(buildWhisperPrompt('en')).toMatch(/^Register an expense of four thousand five hundred pesos for food\./);
  });

  it('is only the example sentence when there are no entities', () => {
    jest.doMock('./whisper-entities', () => ({ ENTITIES: [] }));
    const { buildWhisperPrompt } = require('./whisper-prompt');
    expect(buildWhisperPrompt('es')).toBe('Registra un gasto de cuatro mil quinientos pesos en comida.');
  });

  it('stays short, since long prompts make Whisper hallucinate on silence', () => {
    const { buildWhisperPrompt } = require('./whisper-prompt');
    // Whisper's prompt window is ~224 tokens; keep well under it.
    expect(buildWhisperPrompt('es').length).toBeLessThan(400);
  });
});
