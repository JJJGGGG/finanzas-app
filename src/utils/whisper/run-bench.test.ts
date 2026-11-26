import { summarizeBench } from './run-bench';

jest.mock('whisper.rn', () => ({ initWhisper: jest.fn() }), { virtual: true });
jest.mock('@/utils/files/file-tools', () => ({}));
jest.mock('./bench-clips', () => ({}));

describe('summarizeBench', () => {
  it('averages time over all clips and WER over clips with a reference', () => {
    const summary = summarizeBench({
      model: 'm',
      initMs: 100,
      rows: [
        { model: 'm', clipId: 'a', ms: 2000, transcript: '', wer: 0.5 },
        { model: 'm', clipId: 'b', ms: 6000, transcript: '', wer: null },
        { model: 'm', clipId: 'c', ms: 4000, transcript: '', wer: 0 },
      ],
    });
    expect(summary).toEqual({ count: 3, meanMs: 4000, meanWer: 0.25, underTarget: 2 });
  });

  it('handles no rows', () => {
    expect(summarizeBench({ model: 'm', initMs: 0, rows: [] })).toEqual({
      count: 0,
      meanMs: 0,
      meanWer: null,
      underTarget: 0,
    });
  });
});
