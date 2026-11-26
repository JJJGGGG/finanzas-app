import { Directory, File, Paths } from 'expo-file-system';
import { BENCHMARK_CLIPS_DIR, BenchmarkClipMeta } from './benchmark-clip-format';

/**
 * Saves a recording for the Whisper benchmark. Only called when `isWhisperBenchmarkRecording()`
 * is on. `npm run eval:whisper:add` pulls the clips with adb and deletes them once imported.
 */
export function saveBenchmarkClip(pcm: ArrayBuffer, meta: BenchmarkClipMeta): string {
  const dir = new Directory(Paths.document, BENCHMARK_CLIPS_DIR);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });

  const createdAt = Date.now();
  const id = `${createdAt}`;
  new File(dir, `${id}.pcm`).write(new Uint8Array(pcm));
  new File(dir, `${id}.json`).write(JSON.stringify({ ...meta, createdAt }));
  return id;
}
