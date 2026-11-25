import { AppText } from '@/components/ui/app-text';
import { color, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import { AgentPhase } from './voice-button';

const LABELS: Partial<Record<AgentPhase, { icon: 'microphone' | 'text-recognition' | 'brain'; text: string }>> = {
  listening: { icon: 'microphone', text: 'Escuchando… suelta para enviar' },
  transcribing: { icon: 'text-recognition', text: 'Transcribiendo en el dispositivo' },
  processing: { icon: 'brain', text: 'Interpretando…' },
};

/** Mounted only while listening, so it always starts from zero. */
function ListeningTimer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <AppText variant="caption" tone="tertiary" style={styles.timer}>
      {`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`}
    </AppText>
  );
}

export function AgentStatus({ phase }: { phase: AgentPhase }) {
  const label = LABELS[phase];

  useEffect(() => {
    if (label) AccessibilityInfo.announceForAccessibility(label.text);
  }, [label]);

  if (!label) return null;

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <MaterialCommunityIcons name={label.icon} size={16} color={color.text.secondary} />
      <AppText variant="caption" tone="secondary">
        {label.text}
      </AppText>
      {phase === 'listening' && <ListeningTimer />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2] },
  timer: { fontVariant: ['tabular-nums'] },
});
