import { useMicrophoneRecording } from "@/hooks/use-microphone-recording";
import { Pressable, StyleSheet, Text } from 'react-native';

type RecordAudioButtonProps = {
  callback: (uri: string | undefined) => void;
  loading?: boolean;
}

export default function RecordAudioButton({callback, loading}: RecordAudioButtonProps) {
  const [startRecording, stopRecording, isRecording] = useMicrophoneRecording(callback)

  async function handleRecordStart() {
    try {
      await startRecording()
    } catch (err) {
      console.error(err)
    }
  }
  
  async function handleRecordStop() {
    try {
      await stopRecording()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <Pressable
      style={[styles.recordActionBtn, isRecording ? styles.recording : styles.idle]}
      onPressIn={handleRecordStart}
      onPressOut={handleRecordStop}
      disabled={loading}
    >
      {loading && (
        <Text>Cargando...</Text>
      )}
      {!loading && (
        <Text style={styles.actionText}>
          {isRecording ? '🛑 Stop & Send' : '🎙️ Hold to Speak'}
        </Text>
      )}
    </Pressable>
  ) 
}


const styles = StyleSheet.create({
  recordActionBtn: {
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  idle: {
    backgroundColor: '#007AFF',
  },
  recording: {
    backgroundColor: '#FF3B30',
  },
  actionText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
