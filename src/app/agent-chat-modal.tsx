import { AgentStatus } from '@/components/agent/agent-status';
import { ConfirmationCard } from '@/components/agent/confirmation-card';
import { AgentPhase, VoiceButton } from '@/components/agent/voice-button';
import { isDisplayable, MessageBubble } from '@/components/messages/message-bubble';
import { AppText } from '@/components/ui/app-text';
import { InlineBanner } from '@/components/ui/inline-banner';
import { isWhisperBenchmarkRecording } from '@/config/app-config';
import { useMovementsAgent } from '@/hooks/agent/useMovementsAgent';
import { handleVoiceInput } from '@/hooks/agent/voice-pipeline';
import { useMicrophoneRecording } from '@/hooks/use-microphone-recording';
import { useWhisper } from '@/hooks/use-whisper';
import { Messages, useT } from '@/i18n';
import { color, space } from '@/theme';
import { PAD_MS } from '@/utils/audio/pad-pcm';
import { saveBenchmarkClip } from '@/utils/whisper/benchmark-clips';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type BusyPhase = Exclude<AgentPhase, 'listening'>;

function describeError(err: unknown, t: Messages): string {
  if (err instanceof Error && /permission/i.test(err.message)) {
    return t.agent.errorPermission;
  }
  return t.agent.errorGeneric;
}

export default function VoiceAgentApp() {
  const insets = useSafeAreaInsets();
  const t = useT();
  const { transcribe } = useWhisper();
  const { askAgent, messages, partialAnswer, draft, draftOpen, confirmDraft, discardDraft } = useMovementsAgent();
  const [busyPhase, setBusyPhase] = useState<BusyPhase>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Dev-only: transcripts shown instead of the agent's chat while recording benchmark clips.
  const benchmarkRecording = isWhisperBenchmarkRecording();
  const [benchmarkTranscripts, setBenchmarkTranscripts] = useState<string[]>([]);
  const scrollRef = useRef<ScrollView>(null);

  async function stopRecordingCallback(audio: ArrayBuffer | undefined) {
    try {
      const transcription = await handleVoiceInput(audio, {
        transcribe,
        askAgent,
        benchmarkRecording,
        saveClip: (pcm, t) =>
          saveBenchmarkClip(pcm, {
            language: t.language,
            transcript: t.text,
            model: t.model,
            transcribeMs: t.ms,
            padMs: PAD_MS,
          }),
        onPhase: setBusyPhase,
      });

      if (benchmarkRecording) {
        setBenchmarkTranscripts((previous) => [...previous, transcription.text]);
      }
      setBusyPhase('idle');
    } catch (err) {
      console.error(err);
      setErrorMessage(describeError(err, t));
      setBusyPhase('error');
    }
  }

  const [startRecording, stopRecording, isRecording] = useMicrophoneRecording(stopRecordingCallback);

  function fail(err: unknown) {
    console.error(err);
    setErrorMessage(describeError(err, t));
    setBusyPhase('error');
  }

  const phase: AgentPhase = isRecording ? 'listening' : busyPhase;
  const visibleMessages = messages.filter(isDisplayable);

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.chatArea}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
        {benchmarkRecording && <InlineBanner tone="warning" message={t.agent.benchmarkMode} />}
        {benchmarkTranscripts.map((text, i) => (
          <MessageBubble key={`benchmark-${i}`} message={{ role: 'user', content: text }} />
        ))}
        {visibleMessages.length === 0 && !draft && benchmarkTranscripts.length === 0 && (
          <View style={styles.intro}>
            <AppText variant="title" style={styles.center}>
              {t.agent.introTitle}
            </AppText>
            <AppText tone="secondary" style={styles.center}>
              {t.agent.introBody}
            </AppText>
          </View>
        )}
        {visibleMessages.map((message, i) => (
          <MessageBubble key={i} message={message} />
        ))}
        {partialAnswer ? <MessageBubble message={{ role: 'assistant', content: partialAnswer }} streaming /> : null}
        {/* Keyed on the draft so a new dictation resets the form. */}
        {draft && <ConfirmationCard key={JSON.stringify(draft.values)} draft={draft} onConfirm={confirmDraft} onDiscard={discardDraft} />}
      </ScrollView>

      <View style={styles.controlBar}>
        {phase === 'error' && errorMessage && (
          <InlineBanner
            tone="danger"
            message={errorMessage}
            actionLabel={t.agent.retry}
            onAction={() => {
              setErrorMessage(null);
              setBusyPhase('idle');
            }}
          />
        )}
        <AgentStatus phase={phase} />
        <VoiceButton
          phase={phase}
          locked={draftOpen}
          onPressIn={() => {
            setErrorMessage(null);
            if (busyPhase === 'error') setBusyPhase('idle');
            startRecording().catch(fail);
          }}
          onPressOut={() => {
            stopRecording().catch(fail);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: color.background.canvas },
  chatArea: { padding: space[4], gap: space[3] },
  intro: { gap: space[2], paddingVertical: space[8], paddingHorizontal: space[4] },
  center: { textAlign: 'center' },
  controlBar: {
    gap: space[3],
    paddingHorizontal: space[4],
    paddingTop: space[3],
    paddingBottom: space[4],
    backgroundColor: color.surface.default,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border.subtle,
  },
});
