// 16 kHz mono int16 WAV helpers for benchmark clips (the format the app records and Whisper reads).

export const SAMPLE_RATE = 16000;
const BYTES_PER_SAMPLE = 2;

/** Wraps raw mono int16 PCM in a WAV header. */
export function pcmToWav(pcm: Uint8Array, sampleRate = SAMPLE_RATE): Uint8Array {
  const header = new DataView(new ArrayBuffer(44));
  const ascii = (offset: number, text: string) => [...text].forEach((ch, i) => header.setUint8(offset + i, ch.charCodeAt(0)));
  ascii(0, 'RIFF');
  header.setUint32(4, 36 + pcm.byteLength, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  header.setUint32(16, 16, true); // fmt chunk size
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true); // mono
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * BYTES_PER_SAMPLE, true); // byte rate
  header.setUint16(32, BYTES_PER_SAMPLE, true); // block align
  header.setUint16(34, 16, true); // bits per sample
  ascii(36, 'data');
  header.setUint32(40, pcm.byteLength, true);

  const out = new Uint8Array(44 + pcm.byteLength);
  out.set(new Uint8Array(header.buffer), 0);
  out.set(pcm, 44);
  return out;
}

/** Returns the PCM samples of a 16 kHz mono int16 WAV, or throws if the file is in another format. */
export function wavToPcm(wav: Uint8Array): Uint8Array {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const ascii = (offset: number) => String.fromCharCode(...wav.subarray(offset, offset + 4));
  if (ascii(0) !== 'RIFF' || ascii(8) !== 'WAVE') throw new Error('Not a WAV file.');

  let offset = 12;
  let format: { channels: number; sampleRate: number; bits: number } | undefined;
  while (offset + 8 <= wav.byteLength) {
    const id = ascii(offset);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (id === 'fmt ') {
      format = { channels: view.getUint16(body + 2, true), sampleRate: view.getUint32(body + 4, true), bits: view.getUint16(body + 14, true) };
    } else if (id === 'data') {
      if (!format || format.channels !== 1 || format.sampleRate !== SAMPLE_RATE || format.bits !== 16) {
        throw new Error(`Expected 16 kHz mono 16-bit WAV, got ${JSON.stringify(format)}.`);
      }
      return wav.slice(body, body + size);
    }
    offset = body + size + (size % 2); // chunks are word-aligned
  }
  throw new Error('WAV file has no data chunk.');
}

/** Removes `padMs` of audio from each side (the silence the app adds before transcribing). */
export function stripPadding(pcm: Uint8Array, padMs: number, sampleRate = SAMPLE_RATE): Uint8Array {
  const padBytes = Math.round((sampleRate * padMs) / 1000) * BYTES_PER_SAMPLE;
  if (pcm.byteLength < 2 * padBytes) throw new Error('Clip is shorter than its padding.');
  return pcm.slice(padBytes, pcm.byteLength - padBytes);
}

export function durationMs(pcm: Uint8Array, sampleRate = SAMPLE_RATE): number {
  return Math.round((pcm.byteLength / BYTES_PER_SAMPLE / sampleRate) * 1000);
}
