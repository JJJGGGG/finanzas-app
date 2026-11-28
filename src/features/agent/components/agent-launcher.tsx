import { useT } from '@/i18n';
import { color, elevation, radius, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, View } from 'react-native';

const SIZE = 60;

export function AgentLauncher({ onPress }: { onPress: () => void }) {
  const t = useT();
  return (
    <View style={styles.slot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.agent.launcherLabel}
        accessibilityHint={t.agent.launcherHint}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          elevation[2],
          { backgroundColor: pressed ? color.action.primaryPressed : color.action.primary },
        ]}>
        <MaterialCommunityIcons name="microphone" size={28} color={color.text.onAccent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, alignItems: 'center' },
  button: {
    width: SIZE,
    height: SIZE,
    marginTop: -space[6],
    borderRadius: radius.full,
    // Ink ring gives the green control a 3:1 boundary against white.
    borderWidth: 2,
    borderColor: color.surface.inverse,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
