import type { Transcription } from './whisper-speech-to-text';

/** Receives each recording with its transcription. The normal app does nothing with them. */
export function tapTranscription(_audio: ArrayBuffer, _transcription: Transcription): void {}
