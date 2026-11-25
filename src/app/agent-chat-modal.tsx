import { AgentStatus } from '@/components/agent/agent-status';
import { ConfirmationCard } from '@/components/agent/confirmation-card';
import { AgentPhase, VoiceButton } from '@/components/agent/voice-button';
import { isDisplayable, MessageBubble } from '@/components/messages/message-bubble';
import { AppText } from '@/components/ui/app-text';
import { InlineBanner } from '@/components/ui/inline-banner';
import { useMovementsAgent } from '@/hooks/agent/useMovementsAgent';
import { useMicrophoneRecording } from '@/hooks/use-microphone-recording';
import { useWhisper } from '@/hooks/use-whisper';
import { color, space } from '@/theme';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type BusyPhase = Exclude<AgentPhase, 'listening'>;

function describeError(err: unknown): string {
  if (err instanceof Error && /permission/i.test(err.message)) {
    return 'No hay permiso para usar el micrófono. Actívalo en los ajustes del sistema.';
  }
  return 'No se pudo procesar lo que dijiste. Inténtalo de nuevo.';
}

export default function VoiceAgentApp() {
  const insets = useSafeAreaInsets();
  const { transcribe } = useWhisper();
  const { askAgent, messages, partialAnswer, draft, confirmDraft, discardDraft } = useMovementsAgent();
  const [busyPhase, setBusyPhase] = useState<BusyPhase>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);

  async function stopRecordingCallback(data: string | undefined) {
    try {
      setBusyPhase('transcribing');
      const text = await transcribe(data);

      setBusyPhase('processing');
      const response = await askAgent(text);

      console.log(response);
      setBusyPhase('idle');
    } catch (err) {
      console.error(err);
      setErrorMessage(describeError(err));
      setBusyPhase('error');
    }
  }

  const [startRecording, stopRecording, isRecording] = useMicrophoneRecording(stopRecordingCallback);

  function fail(err: unknown) {
    console.error(err);
    setErrorMessage(describeError(err));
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
        {visibleMessages.length === 0 && !draft && (
          <View style={styles.intro}>
            <AppText variant="title" style={styles.center}>
              ¿Qué gasto quieres registrar?
            </AppText>
            <AppText tone="secondary" style={styles.center}>
              Mantén presionado el micrófono y di, por ejemplo: «Almuerzo, doce mil pesos, hoy».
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
            actionLabel="Reintentar"
            onAction={() => {
              setErrorMessage(null);
              setBusyPhase('idle');
            }}
          />
        )}
        <AgentStatus phase={phase} />
        <VoiceButton
          phase={phase}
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
