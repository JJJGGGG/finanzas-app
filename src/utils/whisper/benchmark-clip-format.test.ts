import { toBenchmarkClipMeta } from './benchmark-clip-format';

it('toBenchmarkClipMeta maps a transcription and the padding to the saved metadata', () => {
  expect(toBenchmarkClipMeta({ text: 'Gasté mil pesos', language: 'es', model: 'ggml-small.bin', ms: 1200 }, 300)).toEqual({
    language: 'es',
    transcript: 'Gasté mil pesos',
    model: 'ggml-small.bin',
    transcribeMs: 1200,
    padMs: 300,
  });
});
