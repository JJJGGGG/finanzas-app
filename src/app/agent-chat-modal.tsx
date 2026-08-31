import { MessageContainer } from '@/components/messages/message-container';
import RecordAudioButton from '@/components/record-audio-button';
import { useAgent } from '@/hooks/agent/use-agent';
import { useWhisper } from '@/hooks/use-whisper';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';


export default function VoiceAgentApp() {
  const insets = useSafeAreaInsets();
  const {transcribe} = useWhisper();
  const {askAgent, messages, partialAnswer} = useAgent([], async () => "")

  async function stopRecordingCallback(data: string | undefined) {
    const text = await transcribe(data);

    const response = await askAgent(text);

    console.log(response)
  }
  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <ScrollView contentContainerStyle={styles.chatArea}>
        <Text style={styles.welcomeText}>How can our agent help you today?</Text>
        <Text style={styles.hintText}>Tap below to start recording. It will play back immediately when you stop.</Text>
        <View>
          {messages.map((message, i) => <MessageContainer key={i} message={message} />)}
          {partialAnswer && <MessageContainer message={{role: "assistant", content: partialAnswer}}/>}
        </View>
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
