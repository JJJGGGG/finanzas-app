import { padPcm16 } from "@/utils/audio/pad-pcm";
import { extractAudioData, RecordingConfig, useAudioRecorder } from "@siteed/audio-studio";
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { useEffect } from "react";

const SAMPLE_RATE = 16000;

const AUDIO_STUDIO_SETTINGS: RecordingConfig = {
  sampleRate: SAMPLE_RATE,
  channels: 1,
  encoding: 'pcm_16bit',
};

/** Silence added before and after the recording so Whisper doesn't drop the first word. */
const PAD_MS = 300;

export function useMicrophoneRecording(callback?: (audio: ArrayBuffer | undefined) => void): [() => Promise<void>, () => Promise<void>, boolean] {
  const { startRecording: startAudioRecorder, stopRecording: stopAudioRecorder, prepareRecording, isRecording } = useAudioRecorder();

  async function requestPermission() {
    const status = await requestRecordingPermissionsAsync();

    if(!status.granted) {
      throw new Error("No permission was given to record audio.")
    }
  }

  useEffect(() => {
    // Pre-initialise the audio pipeline so the mic is live as soon as recording starts.
    requestPermission()
      .then(() => prepareRecording(AUDIO_STUDIO_SETTINGS))
      .catch((err) => console.log("Could not prepare recording:", err));
    // Mount only: prepareRecording isn't guaranteed stable, and re-preparing would reset the pipeline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startRecording() {
    await requestPermission();

    if(isRecording) {
      return;
    }
    await startAudioRecorder(AUDIO_STUDIO_SETTINGS);
  }

  async function stopRecording() {
    if(!isRecording) {
      return;
    }

    const result = await stopAudioRecorder();

    if (result?.fileUri) {
      const extraction = await extractAudioData({
        fileUri: result.fileUri,
        startTimeMs: 0,
        endTimeMs: result.durationMs,
      });

      if (__DEV__) {
        // If these differ, extraction is trimming the recording (a cause of lost first words).
        console.log(`[mic] recorded ${result.durationMs} ms, extracted ${extraction.durationMs} ms`);
      }

      callback?.(padPcm16(extraction.pcmData, extraction.sampleRate || SAMPLE_RATE, PAD_MS));
    }
  }

  return [startRecording, stopRecording, isRecording];
}
