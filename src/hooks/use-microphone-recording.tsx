import { extractAudioData, RecordingConfig, useAudioRecorder } from "@siteed/audio-studio";
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { useEffect } from "react";

const AUDIO_STUDIO_SETTINGS: RecordingConfig = {
  sampleRate: 16000,
  channels: 1,
  encoding: 'pcm_16bit', 
};

export function useMicrophoneRecording(callback?: (uri: string|undefined) => void): [() => Promise<void>, () => Promise<void>, boolean] {
  const { startRecording: startAudioRecorder, stopRecording: stopAudioRecorder, isRecording } = useAudioRecorder();

  async function requestPermission() {
    const status = await requestRecordingPermissionsAsync();
    
    if(!status.granted) {
      throw new Error("No permission was given to record audio.")
    }
  }

  useEffect(() => {
    requestPermission()
      .catch (() => console.log("Not given permission to record"));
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

    if (result.fileUri) {
      const extraction = await extractAudioData({
        fileUri: result.fileUri,
        startTimeMs: 0,
        endTimeMs: result.durationMs,
        includeBase64Data: true
      });  
      callback && callback(extraction.base64Data)
    }
  }

  return [startRecording, stopRecording, isRecording];
}