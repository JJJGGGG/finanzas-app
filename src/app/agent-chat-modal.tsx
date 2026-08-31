import RecordAudioButton from '@/components/record-audio-button';
import { useAgent } from '@/hooks/use-agent';
import { useWhisper } from '@/hooks/use-whisper';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


export default function VoiceAgentApp() {
  const insets = useSafeAreaInsets();
  const {transcribe} = useWhisper();
  const {runAgentLoop} = useAgent()

  async function stopRecordingCallback(data: string | undefined) {
    const text = await transcribe(data);
    console.log(text)
    Alert.alert(text);

    const response = await runAgentLoop(text, [], async () => "");

    console.log(response);
    Alert.alert(response);
  }
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScrollView contentContainerStyle={styles.chatArea}>
        <Text style={styles.welcomeText}>How can our agent help you today?</Text>
        <Text style={styles.hintText}>Tap below to start recording. It will play back immediately when you stop.</Text>
      </ScrollView>

      <View style={styles.controlBar}>
        <RecordAudioButton
          callback={stopRecordingCallback}
          />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  chatArea: { padding: 20, alignItems: 'center' },
  welcomeText: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  hintText: { color: '#666', textAlign: 'center' },
  controlBar: { padding: 20, alignItems: 'center' },
});
