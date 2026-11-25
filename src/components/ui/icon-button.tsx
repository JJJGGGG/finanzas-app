import { color, minTouchTarget, radius } from '@/theme';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

type IconButtonProps = {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  /** Required: icon-only controls need a spoken label. */
  accessibilityLabel: string;
  onPress?: () => void;
  disabled?: boolean;
  selected?: boolean;
  tone?: 'standard' | 'onAccent';
  size?: number;
};

export function IconButton({ icon, accessibilityLabel, onPress, disabled, selected, tone = 'standard', size = 22 }: IconButtonProps) {
  const iconColor = disabled ? color.text.tertiary : tone === 'onAccent' ? color.text.onAccent : color.text.secondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, pressed && { backgroundColor: color.surface.muted }]}>
      <MaterialCommunityIcons name={icon} size={size} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
