import { TRANSCRIPT_TARGET_MS, whisperModelUrl } from '@/config/app-config';
import { downloadFileIfNotExists, stripFilePrefix } from '@/utils/files/file-tools';
// @ts-ignore - Module does not export public static typescript headers
import { initWhisper } from 'whisper.rn';
import { BenchClip, loadClipPcm } from './bench-clips';
import { buildTranscribeOptions } from './transcribe-options';
import { wordErrorRate } from './wer';

export type BenchRow = {
  model: string;
  clipId: string;
  /** Transcription time only (model already loaded). */
  ms: number;
  transcript: string;
  /** Null when the clip has no reference text. */
  wer: number | null;
};

export type BenchModelResult = {
  model: string;
  /** Time to load the model into memory. */
  initMs: number;
  rows: BenchRow[];
};

export type BenchProgress =
  | { stage: 'download'; modelIndex: number; model: string; percent: number }
  | { stage: 'init'; modelIndex: number; model: string }
  | { stage: 'transcribe'; modelIndex: number; model: string; clipIndex: number };

/**
 * Runs every clip through every model, one model in memory at a time: download if needed,
 * load, transcribe all clips with the app's decoding options, release, next model.
 * Every row is also logged as `[bench] …` so results can be copied from the Metro console.
 */
export async function runWhisperBench(
  models: readonly string[],
  clips: BenchClip[],
  onProgress: (progress: BenchProgress) => void,
  onModelDone: (result: BenchModelResult) => void,
): Promise<BenchModelResult[]> {
  const results: BenchModelResult[] = [];

  for (const [modelIndex, model] of models.entries()) {
    const file = await downloadFileIfNotExists(model, whisperModelUrl(model), (percent) =>
      onProgress({ stage: 'download', modelIndex, model, percent }),
    );

    onProgress({ stage: 'init', modelIndex, model });
    const initStartedAt = Date.now();
    const context = await initWhisper({ filePath: stripFilePrefix(file.uri) });
    const initMs = Date.now() - initStartedAt;
    console.log(`[bench] ${model} init ${initMs} ms`);

    const rows: BenchRow[] = [];
    try {
      for (const [clipIndex, clip] of clips.entries()) {
        onProgress({ stage: 'transcribe', modelIndex, model, clipIndex });
        const pcm = loadClipPcm(clip.id);
        const startedAt = Date.now();
        const { promise } = context.transcribeData(pcm, buildTranscribeOptions(clip.language));
        const { result } = await promise;
        const ms = Date.now() - startedAt;
        const transcript = (result as string).trim();
        const wer = clip.reference ? wordErrorRate(clip.reference, transcript) : null;
        rows.push({ model, clipId: clip.id, ms, transcript, wer });
        console.log(
          `[bench] ${model} clip ${clip.id} (${clip.durationMs} ms audio) ${ms} ms` +
            ` wer=${wer === null ? '-' : wer.toFixed(2)}: ${transcript}`,
        );
      }
    } finally {
      await context.release();
    }

    const result = { model, initMs, rows };
    const summary = summarizeBench(result);
    console.log(
      `[bench] ${model} summary: mean ${summary.meanMs} ms, mean wer ${summary.meanWer === null ? '-' : summary.meanWer.toFixed(2)}, ` +
        `${summary.underTarget}/${summary.count} under ${TRANSCRIPT_TARGET_MS} ms`,
    );
    results.push(result);
    onModelDone(result);
  }

  return results;
}

export type BenchSummary = {
  count: number;
  meanMs: number;
  /** Mean over clips that have a reference; null if none do. */
  meanWer: number | null;
  underTarget: number;
};

export function summarizeBench({ rows }: BenchModelResult): BenchSummary {
  const scored = rows.filter((r) => r.wer !== null).map((r) => r.wer as number);
  const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
  return {
    count: rows.length,
    meanMs: rows.length ? Math.round(mean(rows.map((r) => r.ms))) : 0,
    meanWer: scored.length ? mean(scored) : null,
    underTarget: rows.filter((r) => r.ms <= TRANSCRIPT_TARGET_MS).length,
  };
}
