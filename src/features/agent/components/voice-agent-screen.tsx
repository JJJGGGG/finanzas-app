import { AppText } from '@/components/ui/app-text';
import { InlineBanner } from '@/components/ui/inline-banner';
import { isWhisperBenchmarkRecording } from '@/config/app-config';
import { Messages, useT } from '@/i18n';
import { color, space } from '@/theme';
import { type ComponentRef, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVoiceAgent } from '../hooks';
import { AgentStatus } from './agent-status';
import { ConfirmationCard } from './confirmation-card';
import { isDisplayable, MessageBubble } from './message-bubble';
import { VoiceButton } from './voice-button';

type VoiceAgent = ReturnType<typeof useVoiceAgent>;

function describeError(err: unknown, t: Messages): string {
  if (err instanceof Error && /permission/i.test(err.message)) {
    return t.agent.errorPermission;
  }
  return t.agent.errorGeneric;
}

function Transcript({ agent }: { agent: VoiceAgent }) {
  const t = useT();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { messages, partialAnswer, draft, benchmarkTranscripts, confirmDraft, discardDraft } = agent;
  const visibleMessages = messages.filter(isDisplayable);

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={styles.chatArea}
      onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
      {isWhisperBenchmarkRecording() && <InlineBanner tone="warning" message={t.agent.benchmarkMode} />}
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
      {/* Keyed on the draft id so each new dictation resets the form. */}
      {draft && <ConfirmationCard key={draft.id} draft={draft} onConfirm={confirmDraft} onDiscard={discardDraft} />}
    </ScrollView>
  );
}

function ControlBar({ agent }: { agent: VoiceAgent }) {
  const t = useT();
  const { phase, error, dismissError, draftOpen, startListening, stopListening } = agent;
  return (
    <View style={styles.controlBar}>
      {phase === 'error' && error != null && (
        <InlineBanner tone="danger" message={describeError(error, t)} actionLabel={t.agent.retry} onAction={dismissError} />
      )}
      <AgentStatus phase={phase} />
      <VoiceButton phase={phase} locked={draftOpen} onPressIn={startListening} onPressOut={stopListening} />
    </View>
  );
}

/** Record an expense by voice: the agent stages a draft and the user confirms it in the card. */
export function VoiceAgentScreen() {
  const insets = useSafeAreaInsets();
  const agent = useVoiceAgent();
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <Transcript agent={agent} />
      <ControlBar agent={agent} />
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
