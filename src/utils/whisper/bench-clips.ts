import { Language } from '@/utils/settings/language-setting';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Dev-only store for benchmark recordings, so the same audio can be replayed against
 * every Whisper model. Each clip is `<id>.pcm` (16 kHz mono int16, already padded)
 * plus `<id>.json` with its metadata.
 */
export type BenchClip = {
  id: string;
  /** What was actually said. Empty means no WER is computed for this clip. */
  reference: string;
  language: Language;
  createdAt: number;
  durationMs: number;
};

const SAMPLE_RATE = 16000;
const BYTES_PER_SAMPLE = 2;

function clipsDir(): Directory {
  const dir = new Directory(Paths.document, 'whisper-bench');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export function pcmDurationMs(pcm: ArrayBuffer): number {
  return Math.round((pcm.byteLength / BYTES_PER_SAMPLE / SAMPLE_RATE) * 1000);
}

export function saveClip(pcm: ArrayBuffer, reference: string, language: Language): BenchClip {
  const dir = clipsDir();
  const clip: BenchClip = {
    id: `${Date.now()}`,
    reference: reference.trim(),
    language,
    createdAt: Date.now(),
    durationMs: pcmDurationMs(pcm),
  };
  new File(dir, `${clip.id}.pcm`).write(new Uint8Array(pcm));
  new File(dir, `${clip.id}.json`).write(JSON.stringify(clip));
  return clip;
}

/** Saved clips, oldest first. Unreadable entries are skipped. */
export function listClips(): BenchClip[] {
  const clips: BenchClip[] = [];
  for (const entry of clipsDir().list()) {
    if (!(entry instanceof File) || !entry.name.endsWith('.json')) continue;
    try {
      clips.push(JSON.parse(entry.textSync()) as BenchClip);
    } catch (err) {
      console.warn(`[bench] could not read ${entry.name}:`, err);
    }
  }
  return clips.sort((a, b) => a.createdAt - b.createdAt);
}

export function loadClipPcm(id: string): ArrayBuffer {
  const bytes = new File(clipsDir(), `${id}.pcm`).bytesSync();
  // Copy so the buffer holds exactly this clip's bytes (no offset into a larger buffer).
  return bytes.slice().buffer as ArrayBuffer;
}

export function deleteClip(id: string): void {
  const dir = clipsDir();
  for (const name of [`${id}.pcm`, `${id}.json`]) {
    const file = new File(dir, name);
    if (file.exists) file.delete();
  }
}
