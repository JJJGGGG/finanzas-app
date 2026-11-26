import { AppText } from '@/components/ui/app-text';
import { useT } from '@/i18n';
import { color, elevation, radius, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, Pressable, StyleSheet, View } from 'react-native';

export type AgentPhase = 'idle' | 'listening' | 'transcribing' | 'processing' | 'error';

type VoiceButtonProps = {
  phase: AgentPhase;
  onPressIn: () => void;
  onPressOut: () => void;
};

const SIZE = 72;

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

export function VoiceButton({ phase, onPressIn, onPressOut }: VoiceButtonProps) {
  const listening = phase === 'listening';
  const busy = phase === 'transcribing' || phase === 'processing';
  const reduceMotion = useReduceMotion();
  const t = useT();
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!listening || reduceMotion) {
      pulse.setValue(listening ? 1 : 0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [listening, reduceMotion, pulse]);

  const caption = listening ? t.agent.captionListening : busy ? t.agent.captionBusy : t.agent.captionIdle;

  return (
    <View style={styles.root}>
      <View style={styles.stage}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              opacity: pulse,
              transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) }],
            },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={listening ? t.agent.buttonListening : t.agent.buttonIdle}
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          style={({ pressed }) => [
            styles.button,
            busy ? styles.busy : elevation[2],
            !busy && { backgroundColor: pressed || listening ? color.action.primaryPressed : color.action.primary },
          ]}>
          {busy ? (
            <ActivityIndicator color={color.text.secondary} />
          ) : (
            <MaterialCommunityIcons name={listening ? 'stop' : 'microphone'} size={32} color={color.text.onAccent} />
          )}
        </Pressable>
      </View>
      <AppText variant="label" tone="secondary" compact>
        {caption}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: space[2] },
  stage: { width: SIZE * 1.4, height: SIZE * 1.4, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: radius.full,
    backgroundColor: color.action.primary,
    opacity: 0.35,
  },
  button: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.full,
    // Ink ring gives the green control a 3:1 boundary against white.
    borderWidth: 2,
    borderColor: color.surface.inverse,
    alignItems: 'center',
    justifyContent: 'center',
  },
  busy: { backgroundColor: color.surface.muted, borderColor: color.border.strong },
});
