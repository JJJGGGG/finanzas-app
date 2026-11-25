import { color, radius, space } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';
import { AppText } from './app-text';
import { Button } from './button';

type Tone = 'danger' | 'warning' | 'success';

const icons = { danger: 'alert-circle-outline', warning: 'alert-outline', success: 'check-circle-outline' } as const;

type InlineBannerProps = {
  tone: Tone;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function InlineBanner({ tone, message, actionLabel, onAction }: InlineBannerProps) {
  const c = color.status[tone];
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.base, { backgroundColor: c.surface }]}>
      <MaterialCommunityIcons name={icons[tone]} size={20} color={c.text} />
      <AppText variant="body" style={[styles.message, { color: c.text }]}>
        {message}
      </AppText>
      {actionLabel && <Button variant="tertiary" label={actionLabel} onPress={onAction} />}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingLeft: space[3],
    paddingRight: space[1],
    paddingVertical: space[1],
    borderRadius: radius.md,
  },
  message: { flex: 1, paddingVertical: space[2] },
});
